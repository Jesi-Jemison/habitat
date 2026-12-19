import test from 'node:test';import assert from 'node:assert/strict';
import {stageMailbox,refreshReadOnlyToken} from '../integrations/gmail-readonly.mjs';
const cfg={accessToken:'fixture',expectedMailbox:'habitat@example.com',approvedSenders:['alerts@example.com'],afterEpochSeconds:1,seenMessageIds:['seen']};
const json=(v,status=200)=>new Response(JSON.stringify(v),{status});
test('readonly staging does not read unapproved sender contents or replay seen Gmail IDs',async()=>{
 const calls=[];
 const fetcher=async url=>{
  calls.push(url);
  if(url.endsWith('/profile'))return json({emailAddress:cfg.expectedMailbox});
  if(url.includes('messages?'))return json({messages:[{id:'seen'},{id:'one'},{id:'two'}],nextPageToken:'next'});
  if(url.includes('one?format=metadata'))return json({payload:{headers:[{name:'From',value:'Alerts <alerts@example.com>'}]}});
  if(url.includes('two?format=metadata'))return json({payload:{headers:[{name:'From',value:'alerts@wrong.example'}]}});
  if(url.includes('one?format=full'))return json({payload:{mimeType:'multipart/alternative',headers:[{name:'From',value:'alerts@example.com'},{name:'Subject',value:'Rental alert'}],parts:[{mimeType:'text/plain',body:{data:Buffer.from('Address: 1 Example Street\nRent: 700\nListing URL: https://example.com/a\n---\nAddress: 2 Example Street\nRent: 800').toString('base64url')}}]}});
  throw Error('Unexpected request')
 };
 const result=await stageMailbox(cfg,fetcher);
 assert.equal(result.nextPageToken,'next');assert.equal(result.items.length,1);assert.equal(result.items[0].records.length,2);assert.equal(result.items[0].state,'Needs review');
 assert(!calls.some(u=>u.includes('/seen?')||u.includes('two?format=full')))
});
test('mailbox mismatch and unverified source fail before content access',async()=>{
 await assert.rejects(stageMailbox({...cfg,approvedSenders:[]},()=>{throw Error('network called')}),/verified alert sender/);
 await assert.rejects(stageMailbox(cfg,async()=>json({emailAddress:'other@example.com'})),/account mismatch/)
});
test('OAuth refresh rejects unexpected scopes',async()=>{
 const creds={clientId:'x',clientSecret:'x',refreshToken:'x'};
 await assert.rejects(refreshReadOnlyToken(creds,async()=>json({access_token:'x',scope:'https://mail.google.com/'})),/Unexpected Gmail credential scope/)
})
