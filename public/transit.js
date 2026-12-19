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
