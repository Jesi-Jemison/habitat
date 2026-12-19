import test from 'node:test';
import assert from 'node:assert/strict';
import {tripURL,summariseJourney,requestTrip} from '../integrations/tfnsw-trip-planner.mjs';

test('trip request uses verified coordinates and weekday arrival, without putting credentials in URL',async()=>{
 const options={latitude:-33.9,longitude:151.1,destinationStop:'123',date:'20261221'};
 const u=tripURL(options);
 assert.equal(u.searchParams.get('name_origin'),'151.1:-33.9:EPSG:4326');
 assert.equal(u.searchParams.get('depArrMacro'),'arr');
 assert.equal(u.searchParams.get('itdTime'),'0830');
 assert.throws(()=>tripURL({...options,date:'20261220'}));
 assert.throws(()=>tripURL({...options,latitude:null}));
 let request;
 const result=await requestTrip(options,'test-key',async(url,init)=>{request={url,init};return {ok:true,json:async()=>({journeys:[]})}});
 assert.equal(result,null);
 assert(!request.url.href.includes('test-key'));
 assert.equal(request.init.headers.Authorization,'apikey test-key');
});

test('journey duration includes waiting and unknown details remain unknown',()=>{
 const legs=[{origin:{departureTimePlanned:'2026-12-20T21:30:00Z'},destination:{},duration:600,transportation:{product:{class:99}}},{origin:{name:'Station'},destination:{arrivalTimePlanned:'2026-12-20T22:30:00Z'},duration:2400,transportation:{name:'T4',product:{class:1}}}];
 const result=summariseJourney({legs},new Date('2026-12-19T00:00:00Z'));
 assert.equal(result.minutes,60);assert.equal(result.walkingMinutes,10);assert.equal(result.transfers,0);assert.equal(result.status,'planned');
 assert.equal(summariseJourney({legs:[{origin:{},destination:{}}]}),null);
 assert.equal(summariseJourney({legs:[legs[0],{...legs[1],transportation:{product:{class:999}}}]}).transfers,null);
});
