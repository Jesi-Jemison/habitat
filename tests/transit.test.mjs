import test from 'node:test';
import assert from 'node:assert/strict';
import {nextReferenceDay,transitUpdate} from '../public/transit.js';

test('chooses the next Sydney weekday even across weekends and year boundaries',()=>{
 assert.equal(nextReferenceDay(new Date('2026-12-19T00:00:00Z')),'20261221');
 assert.equal(nextReferenceDay(new Date('2026-12-31T23:00:00Z')),'20270104');
});
test('saves only a valid planned journey bound to the same property and address',()=>{
 const property={id:'id',address:'10 Example St',suburb:'Miranda',notes:'keep',media:{photos:['x']}};
 const request={propertyId:'id',address:property.address,suburb:property.suburb,date:'20261221'};
 const journey={status:'planned',propertyId:'id',referenceDate:'20261221',referenceTime:'08:30',minutes:30,checkedAt:'2026-12-19T00:00:00Z',legs:[]};
 const updated=transitUpdate(property,journey,request);
 assert.equal(updated.transitMinutes,30);assert.equal(updated.notes,'keep');assert.deepEqual(updated.media,property.media);
 assert.equal(updated.transitJourney.accuracy,'building-address estimate');
 assert.throws(()=>transitUpdate({...property,address:'11 Example St'},journey,request));
 assert.throws(()=>transitUpdate(property,{...journey,minutes:-1},request));
 assert.throws(()=>transitUpdate(property,{...journey,referenceDate:'20261222'},request));
});

test('unavailable journey messages distinguish known causes without exposing provider internals',async()=>{
 const {unavailableJourneyMessage}=await import('../public/transit.js');
 assert.match(unavailableJourneyMessage({reason:'address-not-uniquely-matched'}),/building address/);
 assert.match(unavailableJourneyMessage({reason:'central-not-uniquely-matched'}),/Central Station/);
 assert.equal(unavailableJourneyMessage({reason:'untrusted arbitrary provider text'}),'No reliable transport result was available for this address.');
});

test('batch selects at most five missing active journeys in filtered order and skips attempted IDs',async()=>{
 const {nextTransitBatch}=await import('../public/transit.js');
 const row=id=>({id,address:'Example St',suburb:'Miranda',transitMinutes:null});
 const rows=[{...row('known'),transitMinutes:25},{...row('leased'),listingStatus:'Leased'},row('tried'),{...row('bad'),suburb:''},...Array.from({length:7},(_,i)=>row(String(i)))];
 assert.deepEqual(nextTransitBatch(rows,new Set(['tried']),99).map(p=>p.id),['0','1','2','3','4']);
 assert.deepEqual(nextTransitBatch(rows,new Set(['tried','0']),2).map(p=>p.id),['1','2']);
 assert.deepEqual(nextTransitBatch(rows,new Set(),0),[]);
});
