import test from 'node:test';
import assert from 'node:assert/strict';
import {mapped,groupsFor,coverage,mapPanel} from '../public/atlas.js';
import {initial,importRecords,regions,filterProperties} from '../public/core.js';
import {displayLocation,locationFor,manualLocation,osmEmbedURL} from '../public/location.js';
import {alertPhoto,availablePhotos,suggestion,suggestFromAlert} from '../public/media.js';
const p={address:'Example St',suburb:'Gymea',url:'https://www.domain.com.au/example-12345678'};
const photoUrl='https://bucket-api.domain.com.au/v1/bucket/image/12345678_1_1_261201_001122-w2048-h1536';
test('all default suburbs have an area fallback, never a precise map or journey pin',()=>{
 for(const suburb of Object.values(regions).join(',').split(',')){
  const home={...p,suburb};
  assert.equal(displayLocation(home).precision,'approximate');
  assert.equal(locationFor(home),null);
  assert(!new URL(osmEmbedURL(home)).searchParams.has('marker'));
 }
 assert.equal(displayLocation({...p,suburb:'Unknown'}),null);
 assert.equal(displayLocation({...p,suburb:'constructor'}),null);
});
test('checked locations override local centres and stale locations never yield exact pins',()=>{
 const home={...p,location:manualLocation(p,-34,151,'exact',true)};
 assert.equal(coverage([home]).exact,1);
 assert.equal(displayLocation({...home,address:'Other'}).precision,'approximate');
});
test('map scope follows filtered and sorted records, with clusters and missing location counts',()=>{
 const rows=filterProperties([{...p,rent:750,baths:2},{...p,rent:700,baths:2},{...p,rent:680,baths:1}],{baths:'2'},'rent:asc');
 assert.deepEqual(mapped(rows).map(i=>i.p.rent),[700,750]);
 assert.equal(groupsFor(mapped(rows),()=>({x:1,y:1}))[0].items.length,2);
 assert.match(mapPanel([...rows,{suburb:'Missing'}]),/2 of 3/);
});
test('image hints require exact provider, listing ID, safe path and resolution',()=>{
 for(const value of [photoUrl+'?track=yes',photoUrl.replace('12345678','12345679'),photoUrl.replace('2048','1'),photoUrl.replace('domain.com.au','evil.invalid')])assert.equal(alertPhoto(p,value),null);
 assert.equal(alertPhoto({...p,url:'https://example.com/12345678'},photoUrl),null);
});
test('staging is idempotent, never approves or loads an image, and respects address changes',()=>{
 const ws=importRecords(initial(),[{...p,photoUrl}]).workspace;
 const home=ws.properties[0];
 assert.equal(suggestion(home).url,photoUrl);
 assert.equal(suggestion({...home,address:'Changed'}),null);
 assert.deepEqual(availablePhotos(home),[]);
 const next=importRecords(ws,[{...p,photoUrl:photoUrl.replace('_1_','_2_')}]).workspace;
 assert.deepEqual(next.properties[0].photoCandidate,home.photoCandidate);
});
test('local quoted-printable email scan retains no mail or tracking links',()=>{
 const rows=[{...p},{...p,media:{confirmed:true}}];
 const text='<img src=3D"'+photoUrl.replace('bucket-api','bucket-=\r\napi')+'"><img src="https://example.com/pixel">';
 assert.equal(suggestFromAlert(rows,text),1);
 assert.equal(suggestFromAlert(rows,text),0);
 assert.equal(rows[1].photoCandidate,undefined);
 assert(!JSON.stringify(rows).includes('pixel'));
});
