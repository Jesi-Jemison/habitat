// Location is tied to the address checked by the user and never represents a travel-time estimate.
const addressKey=value=>String(value||'').normalize('NFKC').trim().toLowerCase().replace(/\s+/g,' ');
export function locationFor(property){
 const loc=property?.location;
 if(!loc||!addressKey(property.address)||loc.addressKey!==addressKey(property.address)||!['exact','approximate'].includes(loc.precision))return null;
 if(typeof loc.latitude!=='number'||typeof loc.longitude!=='number'||!Number.isFinite(loc.latitude)||!Number.isFinite(loc.longitude)||Math.abs(loc.latitude)>90||Math.abs(loc.longitude)>180)return null;
 return loc;
}
export function manualLocation(property,latitude,longitude,precision,confirmed){
 if(!confirmed||!addressKey(property?.address))throw Error('Confirm the location for this property.');
 if(!['exact','approximate'].includes(precision))throw Error('Select the location accuracy.');
 if(String(latitude??'').trim()===''||String(longitude??'').trim()==='')throw Error('Enter both coordinates.');
 const lat=Number(latitude),lon=Number(longitude);
 if(!Number.isFinite(lat)||!Number.isFinite(lon)||Math.abs(lat)>90||Math.abs(lon)>180)throw Error('Enter valid latitude and longitude.');
 return {latitude:lat,longitude:lon,precision,addressKey:addressKey(property.address),source:'manual',checkedAt:new Date().toISOString()};
}
export function locationMapLink(property){
 const loc=locationFor(property);return loc?'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(loc.latitude+','+loc.longitude):'';
}
