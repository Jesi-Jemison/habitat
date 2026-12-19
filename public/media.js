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
