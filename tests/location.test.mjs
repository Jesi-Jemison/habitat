import test from 'node:test';import assert from 'node:assert/strict';
import {manualLocation,locationFor,locationMapLink,osmEmbedURL} from '../public/location.js';
import {initial,importRecords} from '../public/core.js';
const p={address:'1 Example Rd, Sutherland'};
test('manual locations require explicit accuracy, confirmation and valid coordinates',()=>{
 assert.throws(()=>manualLocation(p,'-34','151','exact',false));
 assert.throws(()=>manualLocation(p,'','151','exact',true));
 assert.throws(()=>manualLocation(p,'-91','151','exact',true));
 assert.throws(()=>manualLocation(p,'-34','151','unknown',true));
 const l=manualLocation(p,'-34','151','approximate',true);
 assert.equal(locationFor({...p,location:l}).precision,'approximate');
 assert.match(locationMapLink({...p,location:l}),/query=-34%2C151/);
 assert.equal(locationFor({address:'2 Example Rd, Sutherland',location:l}),null);
});
test('location survives repeat imports and does not change transit or favourites',()=>{
 let w=importRecords(initial(),[{address:p.address,url:'https://example.com/1',transitMinutes:41}]).workspace;
 let first=w.properties[0];first.location=manualLocation(first,'-34','151','approximate',true);first.favourite=true;
 w=importRecords(w,[{address:p.address,url:'https://example.com/1',rent:700}]).workspace;
 assert.equal(locationFor(w.properties[0]).precision,'approximate');assert.equal(w.properties[0].transitMinutes,41);assert.equal(w.properties[0].favourite,true);
});

test('embedded maps label approximate areas without a precise marker',()=>{
 const exact={...p,location:manualLocation(p,'-34','151','exact',true)};
 const approx={...p,location:manualLocation(p,'-34','151','approximate',true)};
 const a=new URL(osmEmbedURL(exact)),b=new URL(osmEmbedURL(approx));
 assert.equal(a.origin,'https://www.openstreetmap.org');assert.equal(a.searchParams.get('marker'),'-34,151');
 assert.equal(b.searchParams.has('marker'),false);assert.notEqual(a.searchParams.get('bbox'),b.searchParams.get('bbox'));
 assert.equal(osmEmbedURL({...approx,address:'Changed address'}),'');
});
