import {stagePhoto} from './media.js';
export const regions = {
  'Sutherland Shire': 'Sutherland,Kirrawee,Gymea,Gymea Bay,Miranda,Caringbah,Caringbah South,Jannali,Como,Oyster Bay,Kareela,Loftus,Engadine,Yarrawarrah,Bangor,Menai,Bonnet Bay,Taren Point,Sylvania,Sylvania Waters,Woolooware,Cronulla,Burraneer,Lilli Pilli,Yowie Bay,Grays Point,Heathcote,Barden Ridge,Illawong,Alfords Point,Woronora',
  'St George': 'Oatley,Mortdale,Penshurst,Hurstville,South Hurstville,Carlton,Allawah,Kogarah,Kogarah Bay,Beverley Park,Blakehurst,Carss Park,Rockdale,Banksia,Arncliffe,Wolli Creek,Bexley,Bexley North,Kingsgrove,Beverly Hills,Narwee,Ramsgate,Sans Souci,Brighton-Le-Sands',
  'Inner West': 'Marrickville,Dulwich Hill,Tempe,Sydenham,St Peters,Newtown,Enmore,Stanmore,Petersham,Lewisham,Summer Hill,Ashfield,Croydon,Hurlstone Park,Canterbury,Earlwood,Camperdown,Annandale,Leichhardt,Lilyfield,Haberfield'
};
export const statuses=['Not started','Preparing','Submitted','Under review','Additional information requested','Approved','Rejected','Withdrawn','Lease signed'];
export const intentions=['Undecided','Going','Not going','Attended','Skipped'];
export const registrations=['Unknown','Not required','Not registered','Registered','Confirmed','Cancelled'];
export const initial=()=>({version:1,properties:[],pending:[],settings:{min:600,max:850,beds:2,regions:structuredClone(regions),origin:'Sutherland Station, NSW',buffer:10,duration:10,weights:{Location:20,Rent:15,Parking:10,Bathrooms:35,'Air conditioning':10,Drive:5,Transit:5}},sources:[],ingestions:[]});
// Match formatting variants while preserving the exact unit and street number.
export const normalAddress=s=>String(s??'').normalize('NFKC').trim().toLowerCase()
 .replace(/\s+/g,' ')
 .replace(/\bnew south wales(?=\s+\d{4}$)/,'nsw')
 .replace(/,\s*(?=nsw\s+\d{4}$)/,' ')
 .replace(/\b(st|rd|ave|pde|cres|dr)(?=\s*,)/g,(_,x)=>({st:'street',rd:'road',ave:'avenue',pde:'parade',cres:'crescent',dr:'drive'}[x]))
 .replace(/\s*([/,])\s*/g,'$1');
export const safeURL=s=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}};
const str=(s,n=500)=>typeof s==='string'?s.trim().slice(0,n):'';
const num=(s,max=100000)=>s===null||s===undefined||s===''?null:Number.isFinite(Number(s))&&Number(s)>=0&&Number(s)<=max?Number(s):null;
export function detectAir(raw){
 if(['Yes','No'].includes(raw.air))return raw.air;
 const text=String(raw.description??'');
 const positive=/\b(?:air[ -]?condition(?:ing|ed|er)|a\/c|reverse[ -]cycle(?:\s+(?:air|cooling|system))?|split[ -]system(?:\s+(?:air|cooling))?|ducted air)\b/i;
 // Conflicting or negated descriptions need human review; they are not evidence of AC.
 if(/\b(?:no|without|not equipped with|not have|does not have)\s+(?:air[ -]?condition(?:ing|er)|a\/c|reverse[ -]cycle|split[ -]system|ducted air)\b/i.test(text))return 'Unknown';
 return positive.test(text)?'Yes':'Unknown';
}
export function cleanRecord(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Each record must be an object.');
 return {address:str(raw.address),suburb:str(raw.suburb,100),propertyType:str(raw.propertyType,100),rent:num(raw.rent),beds:num(raw.beds,100),baths:num(raw.baths,100),parking:num(raw.parking,100),air:detectAir(raw),description:str(raw.description,4000),airEvidence:str(raw.airEvidence,500),email:str(raw.email,320),phone:str(raw.phone,100),floorplan:safeURL(raw.floorplan),driveMinutes:num(raw.driveMinutes,600),transitMinutes:num(raw.transitMinutes,600),routeChecked:str(raw.routeChecked,200),listingStatus:['Available','Review','Leased','Withdrawn'].includes(raw.listingStatus)?raw.listingStatus:'',listingChecked:str(raw.listingChecked,10),inspections:cleanInspections(raw.inspections),source:str(raw.source,120)||'Manual',url:safeURL(raw.url),agency:str(raw.agency,200),agent:str(raw.agent,200),notes:str(raw.notes,4000),mailReference:str(raw.mailReference,100)};
}
function cleanInspections(items){
 if(!Array.isArray(items))return [];
 return items.slice(0,100).filter(i=>i&&/^\d{4}-\d{2}-\d{2}$/.test(i.date)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(i.start)&&/^([01]\d|2[0-3]):[0-5]\d$/.test(i.end)&&i.start<i.end).map(i=>({id:crypto.randomUUID(),date:i.date,start:i.start,end:i.end,intention:'Undecided',registration:'Not registered',availability:'Scheduled',travel:null,url:safeURL(i.url)}));
}
export function importRecords(workspace,records){
 if(!Array.isArray(records)||records.length>1000)throw Error('Provide an array of up to 1,000 records.');
 const next=structuredClone(workspace);let added=0,updated=0,pending=0;
 for(const raw of records){const r=cleanRecord(raw);if(!r.address){const fingerprint=JSON.stringify({...r,inspections:r.inspections.map(({id,...i})=>i)});if(!next.pending.some(p=>p.fingerprint===fingerprint)){next.pending.push({id:crypto.randomUUID(),record:r,fingerprint});pending++}continue}
 const key=normalAddress(r.address);
 const old=next.properties.find(p=>normalAddress(p.address)===key);
 const listing={source:r.source,url:r.url,rent:r.rent,seen:new Date().toISOString(),...(r.mailReference?{mailReference:r.mailReference}:{})};
 if(old){const known=Object.fromEntries(Object.entries(r).filter(([k,v])=>!['address','notes','source','url','mailReference','inspections'].includes(k)&&v!==null&&v!==''&&v!=='Unknown'));Object.assign(old,known); for(const i of r.inspections)if(!old.inspections.some(j=>j.date===i.date&&j.start===i.start&&j.end===i.end))old.inspections.push(i);
 if(!old.listings.some(l=>l.source===listing.source&&l.url===listing.url&&l.rent===listing.rent&&l.mailReference===listing.mailReference))old.listings.push(listing);stagePhoto(old,raw);updated++;
 }else{next.properties.push({...r,id:crypto.randomUUID(),created:new Date().toISOString(),listings:[listing],favourite:false,priority:false,application:'Not started',inspections:r.inspections});stagePhoto(next.properties.at(-1),raw);added++}}
 return {workspace:next,added,updated,pending};
}
export function eligible(p,s){return !['Leased','Withdrawn'].includes(p.listingStatus)&&(p.rent===null||p.rent>=s.min&&p.rent<=s.max)&&(p.beds===null||p.beds>=s.beds)}
// The broader search includes prices above the preferred $800 ceiling.
// This is only a price label; it does not claim the other criteria are met.
export function priceBand(p){
 if(typeof p.rent!=='number'||!Number.isFinite(p.rent))return 'Price unknown';
 if(p.rent>800&&p.rent<=850)return 'Supplementary price range';
 if(p.rent>=600&&p.rent<=800)return 'Preferred price range';
 return 'Outside preferred and supplementary range';
}
export function score(p,s){
 const region=Object.entries(s.regions).find(([,list])=>list.split(',').some(v=>v.trim().toLowerCase()===String(p.suburb??'').trim().toLowerCase()))?.[0];
 const factors=[['Location',20,p.suburb?region==='Sutherland Shire'?1:region?0.7:0.2:null],['Rent',15,p.rent==null?null:Math.max(0,Math.min(1,(s.max-p.rent)/Math.max(1,s.max-s.min)))],['Parking',10,p.parking==null?null:Math.min(p.parking/2,1)],['Bathrooms',35,p.baths==null?null:p.baths>=2?1:0],['Air conditioning',10,!['Yes','No'].includes(p.air)?null:p.air==='Yes'?1:0],['Drive',5,p.driveMinutes==null?null:Math.max(0,1-p.driveMinutes/90)],['Transit',5,p.transitMinutes==null?null:Math.max(0,1-p.transitMinutes/90)]];
 const weighted=factors.map(([k,w,v])=>[k,s.weights?.[k]??w,v]);const total=weighted.reduce((a,[,w])=>a+w,0)||1;const known=weighted.reduce((a,[,w,v])=>a+(v===null?0:w),0);const points=weighted.reduce((a,[,w,v])=>a+(v===null?0:w*v),0);
 return {score:known?Math.round(points/known*100):null,coverage:Math.round(known/total*100),lower:Math.round(points/total*100),upper:Math.round((points+total-known)/total*100),factors:weighted};
}
export function agenda(properties,date,settings){const mins=t=>{const [h,m]=t.split(':').map(Number);return h*60+m};
 const stops=properties.flatMap(p=>p.inspections.filter(i=>i.date===date&&i.intention==='Going'&&i.availability!=='Cancelled').map(i=>({...i,address:p.address,propertyId:p.id}))).sort((a,b)=>a.start.localeCompare(b.start));
 let depart=null;return stops.map((s,i)=>{const previous=stops[i-1];const arrival=previous?depart+settings.buffer+(s.travel===null||s.travel===undefined?0:s.travel):mins(s.start);const effective=Math.max(mins(s.start),arrival);depart=effective+settings.duration;
 const conflict=effective+settings.duration>mins(s.end);
 return {...s,conflict,unknownRoute:!!previous&&(s.travel===null||s.travel===undefined),previous:previous?.address??settings.origin};});
}
export const maps=(origin,destination,mode='driving')=>'https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(origin)+'&destination='+encodeURIComponent(destination)+'&travelmode='+mode;
export function parseCSV(text){const rows=[];let row=[],cell='',quoted=false;for(let i=0;i<text.length;i++){const c=text[i];if(c==='"'){if(quoted&&text[i+1]==='"'){cell+='"';i++}else quoted=!quoted;}else if(!quoted&&c===','){row.push(cell);cell=''}else if(!quoted&&c==='\n'){row.push(cell.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);row=[];cell=''}else cell+=c}if(quoted)throw Error('Unclosed CSV quote.');row.push(cell.replace(/\r$/,''));if(row.some(Boolean))rows.push(row);const headers=rows.shift()||[];return rows.map(r=>Object.fromEntries(headers.map((h,i)=>[h.trim(),r[i]??''])))}

// Manual deterministic extraction only; never follows links or embedded instructions.
// EML encoded/multipart bodies require review instead of guessing.
export function parseMail(input){
 const text=String(input??'').slice(0,200000).replace(/\r\n/g,'\n');
 const headers=text.split('\n\n')[0];
 if(/content-transfer-encoding:\s*(base64|quoted-printable)|content-type:\s*multipart/i.test(headers))throw Error('Encoded or multipart EML: paste the visible plain-text listing details instead.');
 const body=/^(?:Subject|From|To|Message-ID|Date|Content-Type|MIME-Version):/im.test(headers)&&text.includes('\n\n')?text.slice(headers.length+2):text;
 const blocks=body.split(/\n(?:-{3,}|={3,})\n|\n(?=Address:\s*[^\n]+)/i).filter(b=>b.trim());
 const records=[];
 for(const block of blocks){
 const field=(name)=>block.match(new RegExp('^'+name+':\\s*([^\\n]+)','im'))?.[1]?.trim()??'';
 const address=field('Address'); const url=field('Listing URL')||field('URL')||'';
 const rent=field('Rent').match(/\$?\s*([\d,]+)/)?.[1]?.replaceAll(',','')??null;
 const beds=field('Bedrooms').match(/^\d+/)?.[0]??null;
 const baths=field('Bathrooms').match(/^\d+/)?.[0]??null;
 const parking=field('Parking').match(/^\d+/)?.[0]??null;
 if(address||url)records.push({address,url,rent,beds,baths,parking,suburb:field('Suburb'),agency:field('Agency'),source:field('Source')||'Manual email',agent:field('Agent'),email:field('Contact email'),phone:field('Contact phone'),floorplan:field('Floorplan URL'),air:field('Air conditioning'),description:field('Description')});
 }
 if(!records.length)records.push({source:'Manual email',notes:'Address and listing URL require manual identification.'});
 return records;
}


export function upcoming(p,now=new Date()){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(now);
 const get=t=>parts.find(x=>x.type===t).value, stamp=get('year')+'-'+get('month')+'-'+get('day')+'T'+get('hour')+':'+get('minute');
 return (p.inspections??[]).filter(i=>i.availability==='Scheduled'&&i.date+'T'+i.end>=stamp).sort((a,b)=>(a.date+a.start).localeCompare(b.date+b.start));
}
// Personal ratings are user-owned; source imports and automated rescoring never set them.
export function personalRating(p){return Number.isInteger(p.rating)&&p.rating>=1&&p.rating<=5?p.rating:null}
export function rateProperty(workspace,id,rating){
 if(rating!==null&&(!Number.isInteger(rating)||rating<1||rating>5))throw Error('Choose a rating from 1 to 5, or clear it.');
 const next=structuredClone(workspace),p=next.properties.find(p=>p.id===id);
 if(!p)throw Error('Property not found.');
 if(rating===null)delete p.rating;else p.rating=rating;
 return next;
}
export function regionalCandidates(rows,region,settings){
 const suburbs=String(settings.regions[region]??'').split(/[,\n]/).map(s=>s.trim().toLowerCase()).filter(Boolean);
 const matching=rows.filter(p=>suburbs.includes(String(p.suburb??'').trim().toLowerCase())&&eligible(p,settings));
 const verified=matching.filter(p=>p.listingStatus==='Available'&&p.rent!=null&&p.beds!=null);
 return {candidates:filterProperties(verified,{},'match:desc',settings).slice(0,50),recordedAvailable:verified.length,unverified:matching.length-verified.length};
}
export function filterProperties(rows,f={},sort='match:desc',settings=initial().settings,now=new Date()){
 const filtered=rows.filter(p=>{
 for(const key of ['beds','baths','parking'])if(f[key]!==undefined&&f[key]!==''){if(p[key]==null)return false;const v=String(f[key]);if(v.endsWith('+')?p[key]<Number(v.slice(0,-1)):p[key]!==Number(v))return false}
 if(f.min!==undefined&&f.min!==''&&(p.rent==null||p.rent<Number(f.min)))return false;
 if(f.max!==undefined&&f.max!==''&&(p.rent==null||p.rent>Number(f.max)))return false;
 if(f.suburb&&p.suburb!==f.suburb)return false;
 if(f.air&&p.air!==f.air)return false;
 if(f.propertyType&&p.propertyType!==f.propertyType)return false;
 if(f.status&&(p.listingStatus||'Unknown')!==f.status)return false;
 if(f.saved==='Saved'&&!p.favourite||f.saved==='Shortlisted'&&!p.priority)return false;
 if(f.rating&& (personalRating(p)===null||personalRating(p)<Number(f.rating)))return false;
 for(const [key,field] of [['maxDrive','driveMinutes'],['maxTransit','transitMinutes']])if(f[key]!==undefined&&f[key]!==''&&(p[field]==null||p[field]>Number(f[key])))return false;
 if(f.inspection==='yes'&&!upcoming(p,now).length)return false;
 if(f.region&&!settings.regions[f.region]?.split(/[,\n]/).some(s=>s.trim().toLowerCase()===String(p.suburb??'').trim().toLowerCase()))return false;
 return true;
 });
 const [key,dir]=sort.split(':'); const factor=dir==='desc'?-1:1;
 const value=p=>key==='match'?score(p,settings).lower:key==='rating'?personalRating(p):key==='new'?p.created:key==='inspection'?(upcoming(p,now)[0] ? upcoming(p,now)[0].date+'T'+upcoming(p,now)[0].start : null):p[key];
 return filtered.sort((a,b)=>{const x=value(a),y=value(b);if(x==null||x==='')return y==null||y===''?0:1;if(y==null||y==='')return -1;return factor*(typeof x==='number'?x-y:String(x).localeCompare(String(y)))});
}

