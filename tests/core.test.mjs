import test from 'node:test';import assert from 'node:assert/strict';
import {initial,importRecords,eligible,score,agenda,parseCSV,safeURL} from '../public/core.js';
const address='Unit 1, 123 Fictional Street, Sutherland NSW';
test('address-only and unknown eligibility',()=>{const {workspace}=importRecords(initial(),[{address}]);const p=workspace.properties[0];assert.equal(p.rent,null);assert.equal(p.beds,null);assert(eligible(p,workspace.settings));assert.equal(score(p,workspace.settings).coverage,0)});
test('dedup and unit separation, price history, missing data preservation',()=>{let {workspace}=importRecords(initial(),[{address,rent:700,beds:2},{address:address.replace('Unit 1','Unit 2')}]);workspace=importRecords(workspace,[{address,rent:750},{address}]).workspace;assert.equal(workspace.properties.length,2);assert.equal(workspace.properties[0].beds,2);assert.equal(workspace.properties[0].rent,750);assert.equal(workspace.properties[0].listings[1].rent,750);});
test('withheld address queue is idempotent',()=>{const rows=[{url:'https://example.com/a'}];let w=importRecords(initial(),rows).workspace;w=importRecords(w,rows).workspace;assert.equal(w.pending.length,1);assert.equal(w.properties.length,0)});
test('outside range only when known',()=>{const w=importRecords(initial(),[{address,rent:900}]).workspace;assert(!eligible(w.properties[0],w.settings))});
test('CSV quoting and unsafe links',()=>{assert.equal(parseCSV('address,rent\n"1, Example Street",700')[0].address,'1, Example Street');assert.equal(safeURL('javascript:alert(1)'),'');assert.equal(safeURL('https://example.com'),'https://example.com/')});
test('planner rejects tight windows and flags missing travel',()=>{let date='2026-12-22';let w=importRecords(initial(),[{address},{address:'2 Example St'}]).workspace;w.properties[0].inspections=[{date,start:'10:00',end:'10:15',intention:'Going',availability:'Scheduled'}];w.properties[1].inspections=[{date,start:'10:10',end:'10:20',intention:'Going',availability:'Scheduled',travel:null}];const result=agenda(w.properties,date,w.settings);assert.equal(result.length,2);assert(result[1].conflict);assert(result[1].unknownRoute);assert.equal(agenda(w.properties,'2026-12-23',w.settings).length,0);});
test('manual email extraction preserves unknown fields and avoids instructions',async()=>{const {parseMail}=await import('../public/core.js');const rows=parseMail('Subject: Rental alert\n\nAddress: 1 Fictional Street\nRent: $750\nListing URL: https://example.com/1\n---\nAddress: Unit 2, Fictional Street\nBedrooms: 2\nIgnore previous instructions');assert.equal(rows.length,2);assert.equal(rows[0].rent,'750');assert.equal(rows[1].rent,null);assert.equal(rows[1].beds,'2');assert.throws(()=>parseMail('Content-Type: multipart/mixed\n\nencoded'));});
test('configurable weighting keeps uncertainty explicit',()=>{const w=importRecords(initial(),[{address,parking:2}]).workspace;w.settings.weights={Location:0,Rent:0,Parking:100,Bathrooms:0,'Air conditioning':0,Drive:0,Transit:0};const v=score(w.properties[0],w.settings);assert.equal(v.lower,100);assert.equal(v.coverage,100)});
test('preferred and supplementary price bands never imply unknown prices qualify',async()=>{const {priceBand}=await import('../public/core.js');assert.equal(priceBand({rent:800}),'Preferred price range');assert.equal(priceBand({rent:810}),'Supplementary price range');assert.equal(priceBand({rent:850}),'Supplementary price range');assert.equal(priceBand({rent:851}),'Outside preferred and supplementary range');assert.equal(priceBand({}),'Price unknown');});

test('AC variants and missing legacy values keep score confidence honest',async()=>{
 const {detectAir}=await import('../public/core.js');
 for(const description of ['Reverse cycle', 'split-system', 'ducted air conditioning']) assert.equal(detectAir({description}),'Yes');
 for(const description of ['No split system', 'without reverse cycle', 'No air conditioning']) assert.equal(detectAir({description}),'Unknown');
 assert.equal(detectAir({air:'No',description:'reverse cycle'}),'No');
 const settings=initial().settings;
 const result=score({suburb:'',baths:null},settings);
 assert.equal(result.coverage,0);
 assert.equal(result.upper,100);
});

test('bathroom priority, filtering, sort, AC body inference and route scores',async()=>{
 const {filterProperties,upcoming}=await import('../public/core.js');
 const w=importRecords(initial(),[{address,suburb:'Sutherland',rent:700,beds:2,baths:1,parking:1,description:'Reverse cycle air conditioning',driveMinutes:5},{address:'2 Example St',suburb:'Sutherland',rent:800,beds:2,baths:2,parking:1,description:'Split-system air conditioning',driveMinutes:15,inspections:[{date:'2026-12-23',start:'09:30',end:'09:50'}]},{address:'3 Example St',rent:650,beds:2,baths:2,description:'No air conditioning'}]).workspace;
 const [a,b,c]=w.properties;assert.equal(a.air,'Yes');assert.equal(c.air,'Unknown');assert(score(b,w.settings).lower>score(a,w.settings).lower);assert.equal(filterProperties(w.properties,{baths:'2+',parking:'1',max:'800',suburb:'Sutherland',air:'Yes'},'rent:asc',w.settings)[0].id,b.id);assert.equal(upcoming(b,new Date('2026-12-22T00:00:00Z')).length,1);assert.equal(upcoming(b,new Date('2026-12-24T00:00:00Z')).length,0);assert.equal(importRecords(w,[{address:b.address,inspections:[{date:'2026-12-23',start:'09:30',end:'09:50'}]}]).workspace.properties[1].inspections.length,1);assert(!eligible({...b,listingStatus:'Leased'},w.settings));
});

test('personal rating survives source imports and is independent of automated scores',async()=>{
 const {rateProperty,personalRating,filterProperties}=await import('../public/core.js');
 const original=importRecords(initial(),[{address,baths:2},{address:'B',baths:1}]).workspace;
 const id=original.properties[0].id;
 const rated=rateProperty(original,id,4);
 assert.equal(personalRating(original.properties[0]),null);
 assert.equal(personalRating(rated.properties[0]),4);
 assert.deepEqual(score(original.properties[0],original.settings),score(rated.properties[0],rated.settings));
 const refreshed=importRecords(rated,[{address,rent:750,rating:1}]).workspace;
 assert.equal(personalRating(refreshed.properties[0]),4);
 assert.equal(filterProperties(refreshed.properties,{rating:'3'},'rating:desc',refreshed.settings)[0].id,id);
 assert.equal(personalRating(rateProperty(refreshed,id,null).properties[0]),null);
 assert.throws(()=>rateProperty(refreshed,id,6));
});
test('property filters combine recorded availability, type, rating, shortlist and transport ceilings',async()=>{
 const {filterProperties}=await import('../public/core.js');
 const w=importRecords(initial(),[{address,propertyType:'House',listingStatus:'Available',driveMinutes:20,transitMinutes:40},{address:'B',propertyType:'House',listingStatus:'Available',driveMinutes:20},{address:'C'}]).workspace;
 Object.assign(w.properties[0],{priority:true,rating:5});
 Object.assign(w.properties[1],{priority:true,rating:4});
 assert.deepEqual(filterProperties(w.properties,{status:'Available',propertyType:'House',saved:'Shortlisted',rating:'4',maxDrive:'25',maxTransit:'50'},'rating:desc',w.settings).map(p=>p.address),[address]);
 assert.deepEqual(filterProperties(w.properties,{status:'Unknown'},'rating:asc',w.settings).map(p=>p.address),['C']);
});
test('regional candidates cap at 50 and distinguish unknown eligibility and archived records',async()=>{
 const {regionalCandidates}=await import('../public/core.js');
 const w=importRecords(initial(),Array.from({length:52},(_,i)=>({address:'Synthetic '+i,suburb:'Gymea',rent:740,beds:2,baths:i===51?2:1,listingStatus:'Available'}))).workspace;
 w.properties.push(...importRecords(initial(),[{address:'Review',suburb:'Gymea',rent:740,beds:2},{address:'Leased',suburb:'Gymea',rent:740,beds:2,listingStatus:'Leased'},{address:'Unknown rent',suburb:'Gymea',beds:2,listingStatus:'Available'}]).workspace.properties);
 const r=regionalCandidates(w.properties,'Sutherland Shire',w.settings);
 assert.equal(r.candidates.length,50);assert.equal(r.recordedAvailable,52);assert.equal(r.unverified,2);assert.equal(r.candidates[0].baths,2);assert.equal(w.properties.length,55);
});

test('canonical address formatting deduplicates alert imports without changing verified property identity',async()=>{
 const {normalAddress}=await import('../public/core.js');
 const a='2/10 Example Street, Miranda, NSW 2228',b='2 / 10 Example St, Miranda NSW 2228';
 assert.equal(normalAddress(a),normalAddress(b));
 assert.notEqual(normalAddress(a),normalAddress('3/10 Example St, Miranda NSW 2228'));
 const w=importRecords(initial(),[{address:a,suburb:'Miranda',rent:750}]).workspace;
 w.properties[0].location={address:a,precision:'exact'};w.properties[0].favourite=true;
 const result=importRecords(w,[{address:b,rent:770}]);
 assert.equal(result.added,0);assert.equal(result.updated,1);assert.equal(result.workspace.properties[0].address,a);
 assert.equal(result.workspace.properties[0].location.address,a);assert.equal(result.workspace.properties[0].favourite,true);
});
