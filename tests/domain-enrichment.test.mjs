import test from 'node:test';import assert from 'node:assert/strict';
import {domainCandidate,requestDomainCandidate} from '../integrations/domain-enrichment.mjs';
const url='https://www.domain.com.au/6-65-albert-crescent-burwood-nsw-2134-6311594';
const p={address:'6/65 Albert Crescent, Burwood NSW 2134',url,listings:[]};
const payload={id:6311594,addressParts:{displayType:'fullAddress',displayAddress:p.address},geoLocation:{latitude:-33.877,longitude:151.108},media:[{category:'image',type:'photo',url:'https://bucket-api.domain.com.au/v1/bucket/image/one'},{type:'floorplan',url:'https://images.domain.com.au/floor.jpg'},{type:'photo',url:'https://evil.invalid/image'}]};
test('candidate requires exact listing and complete matching address',()=>{
 const c=domainCandidate(p,url,payload);assert.equal(c.photos.length,1);assert.equal(c.floorplans.length,1);assert.equal(c.location.precision,'unverified');assert.equal(c.requiresReview,true);
 assert.throws(()=>domainCandidate(p,url,{...payload,id:22}),/identity/);
 assert.throws(()=>domainCandidate({...p,address:'7/65 Albert Crescent, Burwood NSW 2134'},url,payload),/review/);
 assert.throws(()=>domainCandidate(p,url,{...payload,addressParts:{displayType:'suburb',displayAddress:p.address}}),/review/);
 assert.throws(()=>domainCandidate(p,'https://www.domain.com.au.evil.test/foo-6311594',payload),/identity/);
});
test('network request requires explicit access and stays on approved API host',async()=>{
 let calls=0;const fetchImpl=async(u,options)=>{calls++;assert.equal(u,'https://api.domain.com.au/v1/listings/6311594');assert.equal(options.redirect,'error');return new Response(JSON.stringify(payload))};
 await assert.rejects(requestDomainCandidate({property:p,listingURL:url,token:'test',fetchImpl}),/required/);assert.equal(calls,0);
 const c=await requestDomainCandidate({property:p,listingURL:url,token:'test',accessConfirmed:true,fetchImpl});assert.equal(c.photos.length,1);assert.equal(calls,1);
 await assert.rejects(requestDomainCandidate({property:p,listingURL:url,token:'test',accessConfirmed:true,fetchImpl:async()=>new Response('',{status:403})}),/403/);
});
