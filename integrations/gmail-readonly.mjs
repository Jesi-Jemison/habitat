// Server-only read-only Gmail transport. No credentials, real sender addresses,
// mailbox contents or persistence keys belong in this public module.
// This module is intentionally not registered as a scheduled job.
import {createHash} from 'node:crypto';
import {parseMail} from '../public/core.js';
const GMAIL='https://gmail.googleapis.com/gmail/v1/users/me/';
const TOKEN='https://oauth2.googleapis.com/token';
const SCOPE='https://www.googleapis.com/auth/gmail.readonly';
const email=/^[A-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const limited=(s,n)=>String(s??'').slice(0,n);
const header=(payload,name)=>limited(payload?.headers?.find(h=>h.name?.toLowerCase()===name.toLowerCase())?.value,500);
function approvedFrom(raw,approved){
 const match=String(raw).match(/<([^<>]+)>\s*$/);const address=(match?.[1]??raw).trim().toLowerCase();
 return email.test(address)&&approved.has(address)?address:null
}
async function jsonRequest(url,options,fetcher){
 const response=await fetcher(url,{...options,signal:AbortSignal.timeout(20000)});
 if(!response.ok)throw Error('Gmail request failed ('+response.status+').');
 return response.json()
}
export async function refreshReadOnlyToken({clientId,clientSecret,refreshToken},fetcher=fetch){
 if(!clientId||!clientSecret||!refreshToken)throw Error('Gmail OAuth configuration missing.');
 const body=new URLSearchParams({client_id:clientId,client_secret:clientSecret,refresh_token:refreshToken,grant_type:'refresh_token'});
 const token=await jsonRequest(TOKEN,{method:'POST',headers:{'Content-Type':'application/x-www-form-urlencoded'},body},fetcher);
 if(typeof token.access_token!=='string'||(token.scope&&token.scope.split(' ').some(s=>s!==SCOPE)))throw Error('Unexpected Gmail credential scope.');
 return token.access_token
}
const get=(path,token,fetcher)=>jsonRequest(GMAIL+path,{headers:{Authorization:'Bearer '+token}},fetcher);
function textParts(payload,depth=0){
 if(depth>20||!payload)return [];
 if(payload.mimeType==='text/plain'&&payload.body?.data&&!payload.filename){
  if(payload.body.data.length>400000)return [];
  return [Buffer.from(payload.body.data,'base64url').toString('utf8').slice(0,200000)]
 }
 return (payload.parts??[]).slice(0,100).flatMap(p=>textParts(p,depth+1))
}
export async function stageMailbox({accessToken,expectedMailbox,approvedSenders,labelIds=[],seenMessageIds=[],pageToken,afterEpochSeconds},fetcher=fetch){
 if(!accessToken||!email.test(expectedMailbox??''))throw Error('Configured dedicated mailbox required.');
 const approved=new Set((approvedSenders??[]).map(s=>String(s).trim().toLowerCase()).filter(s=>email.test(s)));
 if(!approved.size)throw Error('At least one verified alert sender is required.');
 if(!Number.isInteger(afterEpochSeconds)||afterEpochSeconds<0)throw Error('A valid discovery start time is required.');
 const profile=await get('profile',accessToken,fetcher);
 if(String(profile.emailAddress).toLowerCase()!==expectedMailbox.toLowerCase())throw Error('Gmail account mismatch. No messages read.');
 const qs=new URLSearchParams({q:'{'+[...approved].map(s=>'from:'+s).join(' ')+'} after:'+afterEpochSeconds,maxResults:'50'});
 if(pageToken)qs.set('pageToken',pageToken);
 for(const id of labelIds)qs.append('labelIds',id);
 const listed=await get('messages?'+qs,accessToken,fetcher);
 const seen=new Set(seenMessageIds);const items=[];
 for(const {id} of listed.messages??[]){
  if(typeof id!=='string'||seen.has(id))continue;
  seen.add(id);
  try{
   const metadata=await get('messages/'+encodeURIComponent(id)+'?format=metadata&metadataHeaders=From',accessToken,fetcher);
   const sender=approvedFrom(header(metadata.payload,'From'),approved);
   if(!sender)continue;
   const msg=await get('messages/'+encodeURIComponent(id)+'?format=full',accessToken,fetcher);
   if(approvedFrom(header(msg.payload,'From'),approved)!==sender)continue;
   const text=textParts(msg.payload).join('\n').slice(0,200000);
   const records=text?parseMail(text).filter(r=>r.address||r.url):[];
   const item={gmailMessageId:id,sender,subject:header(msg.payload,'Subject'),mailMessageId:header(msg.payload,'Message-ID'),receivedAt:msg.internalDate??null,processedAt:new Date().toISOString(),fingerprint:createHash('sha256').update(id).digest('hex'),state:'Needs review',records,reason:records.length?'Provider format requires real-alert validation':'No supported plain-text rental fields'};
   items.push(item)
  }catch(error){items.push({gmailMessageId:id,state:'Retry',reason:limited(error.message,200)})}
 }
 return {items,nextPageToken:listed.nextPageToken??null}
}
