// Optional, server-side Domain Listings Management adapter. It is not scheduled
// or connected to the workspace until API access, image rights and persistence
// are verified. Tokens and private listing details must never be logged.
const allowedImageHosts=new Set(['bucket-api.domain.com.au','images.domain.com.au']);
const cleanAddress=value=>String(value||'').normalize('NFKC').toLowerCase().replace(/[^a-z0-9]+/g,'');
function listingId(url){
 try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||u.hostname!=='www.domain.com.au')return null;return u.pathname.match(/-(\d{5,12})\/?$/)?.[1]||null}catch{return null}
}
function imageURL(value){
 try{const u=new URL(value);return u.protocol==='https:'&&!u.username&&!u.password&&allowedImageHosts.has(u.hostname)?u.href:null}catch{return null}
}
export function domainCandidate(property,listingURL,response){
 const id=listingId(listingURL);
 const known=[property?.url,...(Array.isArray(property?.listings)?property.listings.map(l=>l.url):[])];
 if(!id||!known.includes(listingURL)||String(response?.id)!==id)throw Error('Listing identity mismatch');
 // A full, precise address must match; never treat suburb or a withheld address as an exact match.
 const address=response?.addressParts;
 if(address?.displayType!=='fullAddress'||!address.displayAddress||!property.address||cleanAddress(address.displayAddress)!==cleanAddress(property.address))throw Error('Address requires review');
 const photos=[],floorplans=[];
 for(const item of Array.isArray(response.media)?response.media:[]){
  const url=imageURL(item?.url);if(!url)continue;
  const type=String(item.type||'').toLowerCase(),category=String(item.category||'').toLowerCase();
  if(type==='floorplan'||category==='floorplan')floorplans.push(url);
  else if(type==='photo'||category==='image')photos.push(url);
 }
 const lat=response.geoLocation?.latitude,lon=response.geoLocation?.longitude;
 const location=Number.isFinite(lat)&&Number.isFinite(lon)&&lat>=-90&&lat<=90&&lon>=-180&&lon<=180?{latitude:lat,longitude:lon,precision:'unverified',source:'Domain'}:null;
 return {listingId:id,listingURL,photos:[...new Set(photos)].slice(0,20),floorplans:[...new Set(floorplans)].slice(0,10),location,requiresReview:true};
}
export async function requestDomainCandidate({property,listingURL,token,accessConfirmed,fetchImpl=fetch}){
 if(accessConfirmed!==true||typeof token!=='string'||!token.trim())throw Error('Authorised Domain API access and image permissions required');
 const id=listingId(listingURL);if(!id)throw Error('Invalid Domain listing URL');
 let response;
 try{response=await fetchImpl('https://api.domain.com.au/v1/listings/'+id,{headers:{Authorization:'Bearer '+token,Accept:'application/json'},redirect:'error',signal:AbortSignal.timeout(10000)});}catch{throw Error('Domain request failed');}
 if(!response.ok)throw Error('Domain request failed: '+response.status);
 const length=Number(response.headers.get('content-length'));if(length>500000)throw Error('Domain response too large');
 const body=await response.text();if(body.length>500000)throw Error('Domain response too large');
 let payload;try{payload=JSON.parse(body)}catch{throw Error('Invalid Domain response')}
 return domainCandidate(property,listingURL,payload);
}
