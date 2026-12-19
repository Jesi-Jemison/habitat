// The Hyper bridge is deliberately fail-closed until the Habitat route is deployed.
const endpoint='https://hyper.jesicat.online/api/workspace?habitat=1';
export async function connection(body){
 const response=await fetch(endpoint,{...(body?{method:'POST',body:JSON.stringify(body)}:{}),credentials:'include',cache:'no-store',signal:AbortSignal.timeout(12000)});
 const data=await response.json().catch(()=>null);
 if(!response.ok||data?.app!=='habitat'||data?.mode!=='account'||typeof data.userId!=='string')throw Error('Habitat account bridge is not connected. Sign in through Hyper when the bridge is enabled.');
 return data;
}
