import test from 'node:test';
import assert from 'node:assert/strict';
import {connection,lookupTransit,AccountError} from '../public/account.js';
const endpoint='https://hyper.jesicat.online/api/workspace?habitat=1';
test('account sync passes cookies only to approved exact endpoint and rejects invalid responses',async()=>{
 const original=globalThis.fetch;
 try{
 let request;
 globalThis.fetch=async(url,options)=>{request={url,options};return new Response(JSON.stringify({app:'habitat',mode:'account',userId:'owner',revision:1,data:null}))};
 assert.equal((await connection({userId:'owner',revision:null,data:{}})).userId,'owner');
 assert.equal(request.url,endpoint);assert.equal(request.options.credentials,'include');assert.equal(request.options.method,'POST');
 assert.equal(request.options.headers,undefined);
 globalThis.fetch=async()=>new Response('{}',{status:401});
 await assert.rejects(connection(),e=>e instanceof AccountError&&e.status===401);
 globalThis.fetch=async()=>new Response(JSON.stringify({mode:'account',userId:'owner',revision:1}));
 await assert.rejects(connection(),e=>e instanceof AccountError&&e.status===502);
 globalThis.fetch=async()=>new Response(JSON.stringify({app:'habitat',mode:'account',userId:'owner',revision:0}));
 await assert.rejects(connection(),e=>e instanceof AccountError&&e.status===502);
 }finally{globalThis.fetch=original}
});
test('transit lookup uses the existing scoped account endpoint and handles sign-in errors',async()=>{
 const original=globalThis.fetch;
 try{
  let request;
  globalThis.fetch=async(url,options)=>{request={url,options};return new Response(JSON.stringify({app:'habitat',journey:{status:'unavailable'}}))};
  assert.equal((await lookupTransit('property-id','20261221')).status,'unavailable');
  assert.equal(request.url,endpoint);assert.equal(request.options.credentials,'include');
  assert.deepEqual(JSON.parse(request.options.body),{operation:'transit-lookup',propertyId:'property-id',date:'20261221'});
  globalThis.fetch=async()=>new Response('{}',{status:401});
  await assert.rejects(lookupTransit('property-id','20261221'),e=>e instanceof AccountError&&e.status===401);
 }finally{globalThis.fetch=original}
});
