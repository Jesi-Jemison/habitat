// User-reviewed image links only. No remote fetching, discovery or scraping occurs here.
const httpsURL=value=>{try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password?u.href:''}catch{return ''}};
export function availablePhotos(property){
 const source=httpsURL(property?.media?.listingUrl);
 const known=[property?.url,...(property?.listings||[]).map(l=>l.url)].map(httpsURL);
 if(!source||!known.includes(source)||property?.media?.confirmed!==true)return [];
 return Array.isArray(property.media.photos)?[...new Set(property.media.photos.map(httpsURL).filter(Boolean))].slice(0,20):[];
}
export function reviewedMedia(property,listingUrl,lines,confirmed){
 const source=httpsURL(listingUrl);
 const known=[property.url,...(property.listings||[]).map(l=>l.url)].map(httpsURL).filter(Boolean);
 if(!confirmed)throw Error('Confirm that the photos belong to this listing and may be displayed.');
 if(!source||!known.includes(source))throw Error('Select the original listing recorded for this property.');
 const entries=lines.split(/\r?\n/).map(s=>s.trim()).filter(Boolean);
 if(!entries.length||entries.length>20)throw Error('Enter between 1 and 20 photo URLs.');
 const photos=entries.map(httpsURL);
 if(photos.some(v=>!v))throw Error('Photo links must be valid HTTPS URLs without credentials.');
 return {listingUrl:source,photos:[...new Set(photos)],confirmed:true,reviewedAt:new Date().toISOString(),method:'manual'};
}

// Only allow an untracked, listing-specific image as a pending suggestion.
// No network call and no display authorisation are implied by a match.
export function alertPhoto(property,url=property?.photoCandidate?.url){
 const source=String(property?.url||'');
 const listing=source.match(/^https:\/\/(?:www\.)?domain\.com\.au\/(?:[a-z0-9-]+-)?(\d{6,12})$/i);
 const image=typeof url==='string'&&url.match(/^https:\/\/bucket-api\.domain\.com\.au\/v1\/bucket\/image\/(\d{6,12})_\d+_\d+_\d{6}_\d{6}-w(\d{3,5})-h(\d{3,5})$/);
 if(!listing||!image||listing[1]!==image[1]||Number(image[2])<320||Number(image[3])<200)return null;
 return {url,listingUrl:source,address:property.address,suburb:property.suburb,source:'Domain alert'};
}
export function suggestion(p){
 const candidate=p?.photoCandidate;
 if(!candidate||p.media||candidate.listingUrl!==p.url||candidate.address!==p.address||candidate.suburb!==p.suburb)return null;
 return alertPhoto(p);
}
export function stagePhoto(p,record){
 if(!record||p.media||p.photoCandidate||record.url!==p.url||record.address!==p.address||record.suburb!==p.suburb)return;
 const candidate=alertPhoto(p,record.photoUrl);
 if(candidate)p.photoCandidate=candidate;
}

// Parse only literal image attributes as text. Never instantiate email HTML, load a
// tracking pixel, or follow a redirect. Hints must still pass the listing check.
export function alertImages(text){
 const source=String(text).slice(0,2000000).replace(/=\r?\n/g,'').replace(/=3D/gi,'=');
 const images=new Map();
 for(const [,url,id] of source.matchAll(/<img\s[^>]{0,1500}?\bsrc=["'](https:\/\/bucket-api\.domain\.com\.au\/v1\/bucket\/image\/(\d{6,12})_[\d_]+-w\d+-h\d+)["']/gi)){
  if(!images.has(id))images.set(id,url);
 }
 return images;
}
export function suggestFromAlert(properties,text){
 const images=alertImages(text);
 let count=0;
 for(const p of properties){
  const id=p.url?.match?.(/(\d{6,12})$/)?.[1];
  if(!p.media&&!p.photoCandidate&&images.has(id)){
   const candidate=alertPhoto(p,images.get(id));
   if(candidate){p.photoCandidate=candidate;count++}
  }
 }
 return count;
}
