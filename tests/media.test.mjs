import test from 'node:test';
import assert from 'node:assert/strict';
import {availablePhotos,reviewedMedia} from '../public/media.js';
import {initial,importRecords} from '../public/core.js';
const listing='https://example.com/listing/123';
test('reviewed photos require an exact existing listing and safe HTTPS URLs',()=>{
 const p={url:listing,listings:[]};
 assert.throws(()=>reviewedMedia(p,listing,'https://cdn.example.com/1.jpg',false));
 assert.throws(()=>reviewedMedia(p,'https://example.com/listing/999','https://cdn.example.com/1.jpg',true));
 assert.throws(()=>reviewedMedia(p,listing,'javascript:alert(1)',true));
 assert.throws(()=>reviewedMedia(p,listing,'https://user:pass@cdn.example.com/a',true));
 const media=reviewedMedia(p,listing,'https://cdn.example.com/a\nhttps://cdn.example.com/a',true);
 assert.deepEqual(availablePhotos({...p,media}),['https://cdn.example.com/a']);
 assert.deepEqual(availablePhotos({...p,url:'https://example.com/other',media}),[]);
});
test('subsequent imports preserve manually selected media and unrelated property fields',()=>{
 let ws=importRecords(initial(),[{address:'1 Example Rd',url:listing,rent:700}]).workspace;
 const p=ws.properties[0];p.media=reviewedMedia(p,listing,'https://cdn.example.com/a',true);p.favourite=true;
 ws=importRecords(ws,[{address:'1 Example Rd',url:listing,rent:720}]).workspace;
 assert.equal(ws.properties[0].rent,720);assert.equal(ws.properties[0].favourite,true);assert.equal(availablePhotos(ws.properties[0]).length,1);
});
