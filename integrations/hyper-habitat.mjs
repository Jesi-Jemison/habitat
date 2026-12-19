// Proposed Hyper module (NOT installed): call only after exact origin and verified session.
export const HABITAT_ORIGIN='https://habitat.jesicat.online';
export async function habitatWorkspace(method,body,send,respond,user){
 const fail=(message,status)=>respond({app:'habitat',error:message},status);
 if(!user?.sub)return fail('Sign in through Hyper.',401);
 if(method==='GET'){
  const res=await send('/rest/v1/rpc/habitat_workspace_read',{method:'POST',body:'{}'});
  if(res.status===401||res.status===403)return fail('Sign in through Hyper.',401);
  if(!res.ok)return fail('Workspace could not be loaded.',502);
  const [row]=await res.json();
  return respond({app:'habitat',mode:'account',userId:user.sub,revision:row?.revision??null,data:row?.data??null});
 }
 if(method!=='POST'||body?.userId!==user.sub)return fail('Account changed. Reopen the workspace.',409);
 if(body.revision!==null&&(!Number.isSafeInteger(body.revision)||body.revision<1))return fail('Invalid revision.',400);
 const d=body.data;
 if(!d||d.version!==1||!Array.isArray(d.properties)||!Array.isArray(d.pending)||!d.settings||typeof d.settings!=='object'||!Array.isArray(d.sources))return fail('Invalid workspace.',400);
 if(JSON.stringify(d).length>1500000)return fail('Workspace too large.',413);
 const res=await send('/rest/v1/rpc/habitat_workspace_write',{method:'POST',body:JSON.stringify({expected_revision:body.revision,payload:d})});
 if(res.status===401||res.status===403)return fail('Sign in through Hyper.',401);
 if(!res.ok)return fail('Workspace could not be saved.',502);
 const [row]=await res.json();
 if(!row)return fail('Workspace changed on another device. Reopen and try again.',409);
 return respond({app:'habitat',mode:'account',userId:user.sub,revision:row.revision,data:null});
}
