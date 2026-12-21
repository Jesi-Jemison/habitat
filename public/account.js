// Auth remains in Hyper's secure, HttpOnly shared cookies. No tokens are
// stored in Habitat or passed to its browser JavaScript.
const endpoint='https://hyper.jesicat.online/api/workspace?habitat=1';
export class AccountError extends Error{
 constructor(message,status){super(message);this.name='AccountError';this.status=status}
}
export async function lookupTransit(propertyId,date){
 let response;
 try{response=await fetch(endpoint,{method:'POST',body:JSON.stringify({operation:'transit-lookup',propertyId,date}),credentials:'include',cache:'no-store',signal:AbortSignal.timeout(40000)});}
 catch{throw new AccountError('Could not reach the transport service. Try again later.',0)}
 const result=await response.json().catch(()=>null);
 if(response.status===401)throw new AccountError('Sign in through Hyper to check transport.',401);
 if(response.status===429)throw new AccountError('Transport check limit reached. Please try again later.',429);
 if(!response.ok||result?.app!=='habitat')throw new AccountError('Transport is unavailable. Try again later.',response.status);
 return result.journey;
}
export async function connection(body){
 let response;
 try{response=await fetch(endpoint,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),credentials:'include',cache:'no-store',signal:AbortSignal.timeout(12000)});}
 catch{throw new AccountError('Could not reach your Jesicat account. Try again or open Hyper account settings.',0)}
 const result=await response.json().catch(()=>null);
 if(response.status===401)throw new AccountError('Sign in through Hyper to open your private Habitat workspace.',401);
 if(!response.ok)throw new AccountError(result?.app==='habitat'&&typeof result.error==='string'?result.error:'Habitat account sync is not available. Try again later.',response.status);
 if(result?.app!=='habitat'||result.mode!=='account'||typeof result.userId!=='string'||(result.revision!==null&&(!Number.isSafeInteger(result.revision)||result.revision<1)))throw new AccountError('Habitat account bridge is not yet connected.',502);
 return result;
}

export async function checkGmail(scheduled=false){
 let response;
 try{response=await fetch(endpoint,{method:'POST',body:JSON.stringify({operation:scheduled?'gmail-queue':'gmail-stage'}),credentials:'include',cache:'no-store',signal:AbortSignal.timeout(60000)})}
 catch{throw new AccountError('Could not reach the private Gmail service.',0)}
 const r=await response.json().catch(()=>null);
 if(!response.ok||r?.app!=='habitat'||!Array.isArray(r.items))throw new AccountError(r?.app==='habitat'&&typeof r.error==='string'?r.error:'Private Gmail service unavailable.',response.status);
 return r;
}

