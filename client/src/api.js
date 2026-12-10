export default async function api(path,method='GET',body){
  const res=await fetch('/api'+path,{method,headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)});
  const data=await res.json().catch(()=>({}));
  if(!res.ok) throw new Error(data.error||'Could not reach the server');
  return data;
}
