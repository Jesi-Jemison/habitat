import {displayLocation} from './location.js';
import {availablePhotos,suggestion} from './media.js';
import {upcoming} from './core.js';

export function mapped(rows){
 return rows.map((p,index)=>({p,index,loc:displayLocation(p)}))
  .filter(({loc})=>loc&&Math.abs(loc.latitude)<=85);
}

export function coverage(rows){
 const places=mapped(rows), exact=places.filter(x=>x.loc.precision==='exact').length;
 const photos=rows.map(availablePhotos);
 return {total:rows.length,exact,area:places.length-exact,unknown:rows.length-places.length,
  covers:photos.filter(a=>a.length).length,galleries:photos.filter(a=>a.length>1).length,
  pending:rows.filter(suggestion).length};
}

export function mediaPanel(rows,esc){
 const s=coverage(rows);
 return `<section class="panel"><h2>Photos & locations</h2>
 <p>${s.covers} reviewed covers · ${s.galleries} galleries · ${s.total-s.covers} without a cover</p>
 <p>${s.exact} exact · ${s.area} approximate · ${s.unknown} unmapped</p>
 <form id="photo-alert"><label>Find photo suggestions in a Domain alert<input required type="file" name="file" accept=".eml,.html"></label>
 <p>Choose a genuine Domain alert. Only listing-specific image references are matched locally. No email is uploaded or marked as imported.</p>
 <button>Match alert to saved records</button></form>
 <details><summary>Photo suggestions (${s.pending})</summary>
 <p>Check each original listing and permission before saving. Suggested links stay unloaded until approved.</p>
 ${rows.filter(suggestion).map(p=>`<p>${esc(p.address)} <button data-action="photos" data-id="${esc(p.id)}">Review photo</button></p>`).join('')}
 </details></section>`;
}

export function mapPanel(rows,kind='homes'){
 if(!rows.length)return '';
 const n=mapped(rows).length;
 return `<section class="atlas panel" data-kind="${kind}">
 <div class="atlas-head"><b>${n} of ${rows.length} ${kind} mapped</b>
 ${n?'<button type="button" class="primary" data-load-map>Show map</button>':'<span>Check suburb or set location in Details.</span>'}</div>
 ${n?'<small>Approximate areas use suburb centres or checked estimates. Only checked exact locations get pins. Opening the map requests visible tiles from OpenStreetMap.</small>':''}
 <div class="map-body"></div></section>`;
}

export function groupsFor(items,project){
 const groups=[];
 for(const item of items){
  const point=project(item.loc);
  const found=groups.find(g=>Math.abs(point.x-g.x)<90&&Math.abs(point.y-g.y)<48);
  if(found)found.items.push(item);
  else groups.push({x:point.x,y:point.y,items:[item]});
 }
 return groups;
}
let loading;
function leaflet(){
 if(window.L)return Promise.resolve(window.L);
 if(!loading)loading=new Promise((resolve,reject)=>{
  const script=document.createElement('script');
  script.src='vendor/leaflet.js';
  script.onload=()=>window.L?resolve(window.L):reject(Error());
  script.onerror=()=>reject(Error());
  document.head.append(script);
 }).catch(e=>{loading=null;throw e});
 return loading;
}
const openMaps=new Map();
export function clearMaps(){
 for(const dispose of openMaps.values())dispose();
 openMaps.clear();
}
export function bindMap(root,rows,esc){
 const button=root?.querySelector('[data-load-map]');
 if(!button)return;
 const body=root.querySelector('.map-body');
 button.onclick=async()=>{
  if(openMaps.has(root)){
   openMaps.get(root)();openMaps.delete(root);body.replaceChildren();button.textContent='Show map';return;
  }
  button.disabled=true;
  try{
   const L=await leaflet();
   if(!root.isConnected)return;
   body.innerHTML=`<div class="atlas-tools"><button data-fit>Fit all</button><button data-area>Search this area</button><button data-reset>All results</button></div>
    <div class="atlas-split"><div class="atlas-canvas" aria-label="Interactive property map"></div>
    <div class="atlas-list" aria-label="Map results"></div></div>
    <small role="status"></small> <small>Locality centres adapted from <a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></small>`;
   const items=mapped(rows),planner=root.dataset.kind==='visits';
   const canvas=body.querySelector('.atlas-canvas'),list=body.querySelector('.atlas-list'),status=body.querySelector('[role=status]');
   const map=L.map(canvas,{scrollWheelZoom:false,maxZoom:18,minZoom:3,worldCopyJump:true});
   const observer=new ResizeObserver(()=>map.invalidateSize({pan:false}));
   observer.observe(canvas);
   openMaps.set(root,()=>{observer.disconnect();map.remove()});
   const coords=i=>[i.loc.latitude,i.loc.longitude];
   const fit=()=>map.fitBounds(items.map(coords),{padding:[46,46],maxZoom:items.every(i=>i.loc.precision==='exact')?16:13});
   const layer=L.layerGroup().addTo(map);
   let current=items,selected=null;
   function show(set){
    current=set;
    list.innerHTML='<b>'+set.length+' mapped results</b>'+set.map(({p,index,loc})=>{
     const cover=availablePhotos(p)[0],inspection=upcoming(p)[0];
     return `<article class="atlas-home" data-i="${index}">
      ${cover?'<img class="property-photo" referrerpolicy="no-referrer" loading="lazy" src="'+esc(cover)+'" alt="">':''}
      <button class="atlas-address" data-zoom="${index}">${planner?(index+1)+'. '+esc(p.visitTime)+' · ':''}${esc(p.address)}</button>
      <small>${esc(p.suburb)} · ${loc.precision==='exact'?'Checked pin':'Approximate area'}</small>
      <b>${p.rent==null?'Rent unknown':'$'+esc(p.rent)+' / week'}</b>
      <small>${esc(p.beds??'?')} bed · ${esc(p.baths??'?')} bath · ${esc(p.parking??'?')} car</small>
      ${inspection?'<small>Inspection '+esc(inspection.date)+' '+esc(inspection.start)+'</small>':''}
      <div><button data-action="detail" data-id="${esc(p.id)}">Details</button> <button data-action="fav" data-id="${esc(p.id)}">${p.favourite?'♥ Saved':'♡ Save'}</button></div></article>`;
    }).join('');
    list.scrollTop=0;
   }
   function draw(){
    layer.clearLayers();
    for(const {items:set} of groupsFor(items,loc=>map.latLngToLayerPoint([loc.latitude,loc.longitude]))){
     const first=set[0],many=set.length>1,exact=!many&&first.loc.precision==='exact';
     const rent=first.p.rent;
     const label=many?set.length+' homes':(planner?'#'+(first.index+1)+' ':'')+(rent==null?'View':'$'+Number(rent));
     const title=(many?'Group':exact?'Exact':'Approximate area')+' · '+label;
     const marker=L.marker(coords(first),{title,icon:L.divIcon({className:'area-marker'+(exact?' exact':'')+(set.includes(selected)?' chosen':''),iconSize:[84,44],html:'<span>'+label+'</span>'})}).addTo(layer);
     marker.getElement().setAttribute('aria-label',title);
     marker.on('click',()=>{
      selected=first;show(set);
      if(many&&set.some(i=>i.loc.latitude!==first.loc.latitude||i.loc.longitude!==first.loc.longitude))map.fitBounds(set.map(coords),{padding:[48,48],maxZoom:16});
      draw();
     });
    }
   }
   list.onclick=e=>{
    const b=e.target.closest('[data-zoom]');if(!b)return;
    selected=current.find(i=>i.index===Number(b.dataset.zoom));
    if(selected){map.setView(coords(selected),selected.loc.precision==='exact'?16:13,{animate:false});draw()}
   };
   body.querySelector('[data-fit]').onclick=()=>{selected=null;show(items);fit();draw()};
   body.querySelector('[data-area]').onclick=()=>{selected=null;show(items.filter(i=>map.getBounds().contains(coords(i))));draw()};
   body.querySelector('[data-reset]').onclick=()=>{selected=null;show(items);draw()};
   fit();show(items);map.on('moveend',draw);draw();
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{
    attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    maxZoom:18,referrerPolicy:'strict-origin-when-cross-origin',keepBuffer:0
   }).on('tileerror',()=>{status.textContent='Some map tiles are unavailable. Browse the results list instead.'}).addTo(map);
   button.textContent='Close map';
  }catch{
   openMaps.get(root)?.();openMaps.delete(root);body.textContent='Map unavailable. Your list is still available.';
  }finally{button.disabled=false}
 };
}
