export function canonicalJson(value:unknown):string {
  const normalize=(input:any):any=>{
    if(Array.isArray(input)) return input.map(normalize);
    if(input && typeof input==="object") return Object.fromEntries(Object.keys(input).sort().map(k=>[k,normalize(input[k])]));
    return input;
  };
  return JSON.stringify(normalize(value));
}
export async function sha256(value:unknown):Promise<string> {
  const bytes=new TextEncoder().encode(typeof value==="string"?value:canonicalJson(value));
  const digest=await crypto.subtle.digest("SHA-256",bytes);
  return [...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,"0")).join("");
}
export async function contentHash<T extends Record<string,unknown>>(record:T):Promise<string> {
  const {sha256: _ignored,...content}=record;
  return sha256(content);
}
