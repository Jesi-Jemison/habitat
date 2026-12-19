import test from 'node:test';
import assert from 'node:assert/strict';
import {initial,parseMail} from '../public/core.js';
import {upsertSource,mailFingerprint,emailMetadata,importReviewedMail} from '../public/discovery.js';
test('source register persists and validates activation and receipt',()=>{
 const source={name:'Sample',url:'https://example.com/rent',criteria:'2+ beds',status:'Active',verified:'2026-12-19',frequency:'Daily'};
 let w=upsertSource(initial(),source);
 assert.equal(w.sources[0].status,'Active');
 assert.equal(w.sources[0].received,false);
 assert.throws(()=>upsertSource(w,source),/already registered/);
 assert.throws(()=>upsertSource(w,{...source,processed:'yes'},w.sources[0].id),/received/);
 w=upsertSource(w,{...source,received:'yes',processed:'yes'},w.sources[0].id);
 assert.equal(w.sources.length,1);
 assert(w.sources[0].processed);
});
test('manual EML review stores provenance and replay creates no duplicate property or import',async()=>{
 const input='From: Alerts <alerts@example.com>\r\nSubject: Listings\r\nMessage-ID: <test@example.com>\r\n\r\nAddress: 1 Example Street\r\nRent: 700\r\nListing URL: https://example.com/a\r\n---\r\nAddress: 2 Example Street\r\nRent: 800\r\nListing URL: https://example.com/b';
 const meta={...emailMetadata(input),fingerprint:await mailFingerprint(input)};
 let r=importReviewedMail(initial(),parseMail(input),meta);
 assert.equal(r.added,2);
 assert.equal(r.workspace.ingestions.length,1);
 assert.equal(r.workspace.properties[0].listings[0].mailReference,r.workspace.ingestions[0].id);
 const replay=importReviewedMail(r.workspace,parseMail(input),{...meta,fingerprint:await mailFingerprint(input.replace(/\r\n/g,'\n'))});
 assert(replay.duplicate);
 assert.equal(replay.workspace.properties.length,2);
 assert.equal(replay.workspace.ingestions.length,1);
});
test('unrelated email URLs never become listing URLs',()=>{
 const r=parseMail('Subject: Security alert\n\nSee https://example.com/account');
 assert.equal(r.length,1);assert.equal(r[0].url,undefined);
});

test('Gmail reviewed intake requires direct canonical URL and full address; duplicate IDs are retained',async()=>{
 const {importReviewedMail}=await import('../public/discovery.js');const {initial}=await import('../public/core.js');
 const meta={fingerprint:'a'.repeat(64),gmailMessageId:'fixture-1',messageId:'fixture-message'};
 const base=initial();
 assert.throws(()=>importReviewedMail(base,[{address:'2 Example Street, Miranda',url:'https://tracker.example.com/1'}],meta),/complete NSW address/);
 const result=importReviewedMail(base,[{address:'2 Example Street, Miranda NSW 2228',url:'https://www.domain.com.au/fixture-12345678'}],meta);
 assert.equal(result.added,1);assert.equal(result.workspace.ingestions[0].gmailMessageId,'fixture-1');
 assert(importReviewedMail(result.workspace,[{address:'Other NSW 2228'}],{...meta,fingerprint:'b'.repeat(64)}).duplicate);
});
