import test from 'node:test';
import assert from 'node:assert/strict';
import {connection,AccountError} from '../public/account.js';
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
