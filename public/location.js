// Location is tied to the address checked by the user and never represents a travel-time estimate.
const addressKey=value=>String(value||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
export function locationFor(property){
 const loc=property?.location;
 if(!loc||!addressKey(property.address)||loc.addressKey!==addressKey(property.address)||!['exact','approximate'].includes(loc.precision))return null;
 if(typeof loc.latitude!=='number'||typeof loc.longitude!=='number'||!Number.isFinite(loc.latitude)||!Number.isFinite(loc.longitude)||Math.abs(loc.latitude)>90||Math.abs(loc.longitude)>180)return null;
 return loc;
}
export function manualLocation(property,latitude,longitude,precision,confirmed){
 if(!confirmed||!addressKey(property?.address))throw Error('Confirm the location for this property.');
 if(!['exact','approximate'].includes(precision))throw Error('Select the location accuracy.');
 if(String(latitude??'').trim()===''||String(longitude??'').trim()==='')throw Error('Enter both coordinates.');
 const lat=Number(latitude),lon=Number(longitude);
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Enter valid latitude and longitude.');
 return {latitude:lat,longitude:lon,precision,addressKey:addressKey(property.address),source:'manual',checkedAt:new Date().toISOString()};
}
export function locationMapLink(property){
 const loc=locationFor(property);return loc?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(loc.latitude+','+loc.longitude):'';
}
// OpenStreetMap's interactive share embed is loaded only after a user action.
// Approximate locations show a wider area without an exact marker.
export function osmEmbedURL(property){
 const loc=displayLocation(property);if(!loc||Math.abs(loc.latitude)>84.9)return '';
 const delta=loc.precision==='exact'?0.008:0.04;
 const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
 const lon=loc.longitude,lat=loc.latitude;
 const bbox=[clamp(lon-delta,-180,180),clamp(lat-delta,-85,85),clamp(lon+delta,-180,180),clamp(lat+delta,-85,85)].map(n=>n.toFixed(6)).join(',');
 const params=new URLSearchParams({bbox,layer:'mapnik'});
 if(loc.precision==='exact')params.set('marker',lat+','+lon);
 return 'https://www.openstreetmap.org/export/embed.html?'+params.toString();
}

import {suburbs} from './suburbs.js';
// This fallback is for display only. Never expose it to journey lookup or manual edits.
export function displayLocation(p){
 const checked=locationFor(p);
 if(checked)return checked;
 const key=String(p?.suburb||'').trim().toLowerCase();
 if(!Object.hasOwn(suburbs,key))return null;
 const [latitude,longitude]=suburbs[key];
 return {latitude,longitude,precision:'approximate',source:'GeoNames',addressKey:addressKey(p.address)};
}
