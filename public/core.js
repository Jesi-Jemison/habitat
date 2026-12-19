export const regions = {
  'Sutherland Shire': 'Sutherland,Kirrawee,Gymea,Gymea Bay,Miranda,Caringbah,Caringbah South,Jannali,Como,Oyster Bay,Kareela,Loftus,Engadine,Yarrawarrah,Bangor,Menai,Bonnet Bay,Taren Point,Sylvania,Sylvania Waters,Woolooware,Cronulla,Burraneer,Lilli Pilli,Yowie Bay,Grays Point,Heathcote,Barden Ridge,Illawong,Alfords Point,Woronora',
  'St George': 'Oatley,Mortdale,Penshurst,Hurstville,South Hurstville,Carlton,Allawah,Kogarah,Kogarah Bay,Beverley Park,Blakehurst,Carss Park,Rockdale,Banksia,Arncliffe,Wolli Creek,Bexley,Bexley North,Kingsgrove,Beverly Hills,Narwee,Ramsgate,Sans Souci,Brighton-Le-Sands',
  'Inner West': 'Marrickville,Dulwich Hill,Tempe,Sydenham,St Peters,Newtown,Enmore,Stanmore,Petersham,Lewisham,Summer Hill,Ashfield,Croydon,Hurlstone Park,Canterbury,Earlwood,Camperdown,Annandale,Leichhardt,Lilyfield,Haberfield'
};
export const statuses=['Not started','Preparing','Submitted','Under review','Additional information requested','Approved','Rejected','Withdrawn','Lease signed'];
export const intentions=['Undecided','Going','Not going','Attended','Skipped'];
export const registrations=['Unknown','Not required','Not registered','Registered','Confirmed','Cancelled'];
export const initial=()=>({version:1,properties:[],pending:[],settings:{min:600,max:850,beds:2,regions:structuredClone(regions),origin:'Sutherland Station, NSW',buffer:10,duration:10,weights:{Location:25,Rent:20,Parking:15,Bathrooms:10,'Air conditioning':10,Drive:10,Transit:10}},sources:[],ingestions:[]});
export const normalAddress=s=>String(s??'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ').replace(/\s*([/,])\s*/g,'$1');
export const safeURL=s=>{try{const u=new URL(s);return ['http:','https:'].includes(u.protocol)&&!u.username&&!u.password?u.href:''}catch{return ''}};
const str=(s,n=500)=>typeof s==='string'?s.trim().slice(0,n):'';
const num=(s,max=100000)=>s===null||s===undefined||s===''?null:Number.isFinite(Number(s))&&Number(s)>=0&&Number(s)<=max?Number(s):null;
export function cleanRecord(raw){
 if(!raw||typeof raw!=='object'||Array.isArray(raw))throw Error('Each record must be an object.');
 return {address:str(raw.address),suburb:str(raw.suburb,100),rent:num(raw.rent),beds:num(raw.beds,100),baths:num(raw.baths,100),parking:num(raw.parking,100),air:['Yes','No'].includes(raw.air)?raw.air:'Unknown',source:str(raw.source,120)||'Manual',url:safeURL(raw.url),agency:str(raw.agency,200),agent:str(raw.agent,200),notes:str(raw.notes,4000),mailReference:str(raw.mailReference,100)};
}
export function importRecords(workspace,records){
 if(!Array.isArray(records)||records.length>1000)throw Error('Provide an array of up to 1,000 records.');
 const next=structuredClone(workspace);let added=0,updated=0,pending=0;
 for(const raw of records){const r=cleanRecord(raw);if(!r.address){const fingerprint=JSON.stringify(r);if(!next.pending.some(p=>p.fingerprint===fingerprint)){next.pending.push({id:crypto.randomUUID(),record:r,fingerprint});pending++}continue}
 const key=normalAddress(r.address);
 const old=next.properties.find(p=>normalAddress(p.address)===key);
 const listing={source:r.source,url:r.url,rent:r.rent,seen:new Date().toISOString(),...(r.mailReference?{mailReference:r.mailReference}:{})};
 if(old){const known=Object.fromEntries(Object.entries(r).filter(([k,v])=>!['notes','source','url','mailReference'].includes(k)&&v!==null&&v!==''&&v!=='Unknown'));Object.assign(old,known);
 if(!old.listings.some(l=>l.source===listing.source&&l.url===listing.url&&l.rent===listing.rent&&l.mailReference===listing.mailReference))old.listings.push(listing);updated++;
 }else{next.properties.push({...r,id:crypto.randomUUID(),created:new Date().toISOString(),listings:[listing],favourite:false,priority:false,application:'Not started',inspections:[]});added++}}
 return {workspace:next,added,updated,pending};
}
export function eligible(p,s){return (p.rent===null||p.rent>=s.min&&p.rent<=s.max)&&(p.beds===null||p.beds>=s.beds)}
export function score(p,s){
 const region=Object.entries(s.regions).find(([,list])=>list.split(',').some(v=>v.trim().toLowerCase()===p.suburb.toLowerCase()))?.[0];
 const factors=[['Location',25,p.suburb?region==='Sutherland Shire'?1:region?0.7:0.2:null],['Rent',20,p.rent===null?null:Math.max(0,Math.min(1,(s.max-p.rent)/Math.max(1,s.max-s.min)))],['Parking',15,p.parking===null?null:Math.min(p.parking/2,1)],['Bathrooms',10,p.baths===null?null:Math.min(p.baths/2,1)],['Air conditioning',10,p.air==='Unknown'?null:p.air==='Yes'?1:0],['Drive',10,null],['Transit',10,null]];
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
 if(address||url)records.push({address,url,rent,beds,baths,parking,suburb:field('Suburb'),agency:field('Agency'),source:field('Source')||'Manual email'});
 }
 if(!records.length)records.push({source:'Manual email',notes:'Address and listing URL require manual identification.'});
 return records;
}

