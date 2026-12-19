// Source register and reviewed manual imports; no network or Gmail credentials.
import {importRecords,safeURL} from './core.js';
export const sourceStates=['Not configured','Awaiting verification','Active','Paused','Blocked'];
const clean=(v,n=500)=>String(v??'').trim().slice(0,n);
export function upsertSource(workspace,input,id=''){
 const next=structuredClone(workspace);
 next.sources??=[];
 const name=clean(input.name,120),url=safeURL(input.url);
 if(!name||!url)throw Error('Enter a source name and valid website URL.');
 const previous=next.sources.find(s=>s.id===id);
 if(id&&!previous)throw Error('Source no longer exists.');
 if(next.sources.some(s=>s.id!==id&&s.name.toLowerCase()===name.toLowerCase()&&s.url===url))throw Error('This source is already registered.');
 const record={id:id||crypto.randomUUID(),name,url,criteria:clean(input.criteria,1000),registration:clean(input.registration,120),status:sourceStates.includes(input.status)?input.status:'Not configured',frequency:clean(input.frequency,100),sender:clean(input.sender,320),verified:clean(input.verified,10),blocker:clean(input.blocker,1000),received:input.received==='yes'||input.received===true,processed:input.processed==='yes'||input.processed===true};
 if(record.processed&&!record.received)throw Error('Confirm an alert was received before marking it processed.');
 if(record.status==='Active'&&!/^\d{4}-\d{2}-\d{2}$/.test(record.verified))throw Error('Record the alert verification date before marking it active.');
 if(previous)next.sources=next.sources.map(s=>s.id===id?record:s);else next.sources.push(record);
 return next;
}
export async function mailFingerprint(input){
 const bytes=new TextEncoder().encode(String(input).replace(/\r\n/g,'\n').trim());
 return [...new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))].map(b=>b.toString(16).padStart(2,'0')).join('');
}
export function emailMetadata(input){
 const text=String(input).replace(/\r\n/g,'\n');
 const header=text.split('\n\n',1)[0].replace(/\n[ \t]+/g,' ');
 const field=name=>clean(header.match(new RegExp('^'+name+':\\s*([^\\n]+)','im'))?.[1],320);
 return {sender:field('From'),subject:field('Subject'),messageId:field('Message-ID'),receivedAt:field('Date')};
}
export function importReviewedMail(workspace,records,metadata){
 if(!metadata||!/^([a-f0-9]{64})$/.test(metadata.fingerprint))throw Error('Email review is missing its import reference.');
 const existing=workspace.ingestions??[];
 if(existing.some(i=>i.fingerprint===metadata.fingerprint||(metadata.gmailMessageId&&i.gmailMessageId===metadata.gmailMessageId)||(metadata.messageId&&i.messageId===metadata.messageId)))return {workspace,added:0,updated:0,pending:0,duplicate:true};
 if(!Array.isArray(records)||!records.length)throw Error('Review at least one extracted record.');
 if(metadata.gmailMessageId&&records.some(r=>!/(?:NSW|New South Wales)\s+\d{4}$/i.test(String(r.address??'').trim())||!canonicalListing(r.url)))throw Error('Review each Gmail candidate: enter its complete NSW address and canonical property listing URL.');
 const id=crypto.randomUUID();
 const result=importRecords(workspace,records.map(r=>({...r,mailReference:id})));
 result.workspace.ingestions=[...existing,{id,fingerprint:metadata.fingerprint,sender:clean(metadata.sender,320),subject:clean(metadata.subject,320),messageId:clean(metadata.messageId,320),receivedAt:clean(metadata.receivedAt,100),processedAt:new Date().toISOString(),status:metadata.gmailMessageId?'Reviewed Gmail import':'Reviewed manual import',...(metadata.gmailMessageId?{gmailMessageId:clean(metadata.gmailMessageId,320)}:{}),added:result.added,updated:result.updated,pending:result.pending}];
 return result;
}

export function canonicalListing(raw){try{const u=new URL(raw);return u.protocol==='https:'&&!u.username&&!u.password&&!u.search&&!u.hash&&(['domain.com.au','www.domain.com.au'].includes(u.hostname)&&/\d{6,}$/.test(u.pathname)||['realestate.com.au','www.realestate.com.au'].includes(u.hostname)&&/\d{6,}$/.test(u.pathname))}catch{return false}}
