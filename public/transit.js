// A comparison journey is the next weekday, arriving by 8:30am in Sydney.
export function nextReferenceDay(now=new Date()) {
 const parts=Object.fromEntries(new Intl.DateTimeFormat('en-AU',{timeZone:'Australia/Sydney',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(now).map(p=>[p.type,p.value]));
 const date=new Date(Date.UTC(+parts.year,+parts.month-1,+parts.day));
 do { date.setUTCDate(date.getUTCDate()+1); } while ([0,6].includes(date.getUTCDay()));
 return date.toISOString().slice(0,10).replaceAll('-','');
}

export function transitUpdate(property,journey,request) {
 if (!property || property.id!==request.propertyId || property.address!==request.address || property.suburb!==request.suburb) throw Error('The property changed while checking transport. Please retry.');
 if (journey?.status!=='planned' || journey.propertyId!==property.id || journey.referenceDate!==request.date || journey.referenceTime!=='08:30' || !Number.isInteger(journey.minutes) || journey.minutes<1 || journey.minutes>600 || !Array.isArray(journey.legs) || !Number.isFinite(Date.parse(journey.checkedAt))) throw Error('The transport result could not be verified.');
 return {...property,transitMinutes:journey.minutes,transitJourney:{...journey,address:property.address,suburb:property.suburb,accuracy:'building-address estimate'}};
}

export function unavailableJourneyMessage(journey){
 const messages={
  'provider-not-configured':'Transport provider is not configured on the server.',
  'invalid-reference-date':'The journey date is outside the supported weekday window.',
  'invalid-property':'The property could not be read for transport.',
  'property-not-found':'The property is no longer in this workspace.',
  'address-not-uniquely-matched':'TfNSW could not uniquely match the building address. Check the listing address; no travel time was saved.',
  'central-not-uniquely-matched':'TfNSW could not uniquely match Central Station. No travel time was saved.',
  'journey-not-found':'TfNSW returned no usable journey for the reference time.',
  'journey-outside-reference':'TfNSW did not return a journey arriving by the reference time.'
 };
 return Object.hasOwn(messages,journey?.reason)?messages[journey.reason]:'No reliable transport result was available for this address.';
}

// A bounded batch follows the current filtered order, never overwrites existing
// journey values, and skips unavailable/deactivated listings.
export function nextTransitBatch(properties,attempted=new Set(),limit=5){
 return properties.filter(p=>p?.id&&p.address?.trim()&&p.suburb?.trim()&&p.transitMinutes==null&&!['Leased','Withdrawn'].includes(p.listingStatus)&&!attempted.has(p.id)).slice(0,Math.max(0,Math.min(5,Number.isInteger(limit)?limit:5)));
}
