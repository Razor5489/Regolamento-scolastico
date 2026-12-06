/* Nightfall Hogwarts — archiviazione esclusivamente GitHub.
   Nessun token viene pubblicato, inviato a servizi terzi o salvato in chiaro.
   Per usare l'editor serve un token GitHub "Contents: Read and write"
   limitato al repository Razor5489/Regolamento-scolastico.
*/
"use strict";
const NightfallGitHub=(()=>{
 const REPOSITORY="Razor5489/Regolamento-scolastico";
 const BRANCH="main";
 const FILE_URL="https://api.github.com/repos/"+REPOSITORY+"/contents/regolamento.json";
 const REPO_URL="https://api.github.com/repos/"+REPOSITORY;
 const VAULT_KEY="nightfall-gh-editor-v1";
 const ITERATIONS=280000;
 const encoder=new TextEncoder();
 const decoder=new TextDecoder();
 function bytesToBase64(bytes){
  let binary="";
  for(let i=0;i<bytes.length;i+=8192)
   binary+=String.fromCharCode(...bytes.subarray(i,i+8192));
  return btoa(binary);
 }
 function base64ToBytes(value){
  const binary=atob(String(value).replace(/\s/g,""));
  return Uint8Array.from(binary,c=>c.charCodeAt(0));
 }
 function httpError(code,body,headers){
  const error=new Error(
   code===401?"Token GitHub non valido, scaduto o revocato.":
   code===403&&headers.get("x-ratelimit-remaining")==="0"?"Limite temporaneo delle API GitHub raggiunto. Riprova più tardi.":
   code===403?"GitHub ha negato i permessi. Il token deve avere Contents: Read and write sul repository Regolamento-scolastico.":
   code===404?"File o repository non accessibile con questo account GitHub.":
   code===409||code===422?"Un'altra modifica è stata pubblicata nel frattempo. Scarica la bozza, poi ricarica.":
   "Richiesta GitHub non riuscita (HTTP "+code+")."
  );
  error.status=code;
  return error;
 }
 async function request(url,token=null,{method="GET",body}={}){
  const headers={
   "Accept":"application/vnd.github+json",
   "X-GitHub-Api-Version":"2022-11-28",
   ...(token?{"Authorization":"Bearer "+token}:{}),
   ...(body!==undefined?{"Content-Type":"application/json"}:{})
  };
  let response;
  try{
   response=await fetch(url,{
    method,headers,cache:"no-store",
    ...(body===undefined?{}:{body:JSON.stringify(body)})
   });
  }catch{
   throw new Error("Impossibile raggiungere GitHub. Controlla la connessione e riprova.");
  }
  const value=await response.json().catch(()=>({}));
  if(!response.ok)throw httpError(response.status,value,response.headers);
  return value;
 }
 function isToken(value){
  return /^(github_pat_|ghp_|gho_|ghu_|ghs_|ghr_)[A-Za-z0-9_]+$/.test(String(value||"").trim());
 }
 async function checkAccess(token){
  if(!isToken(token))throw new Error("Inserisci un token GitHub valido, non la password del vecchio sito.");
  const repo=await request(REPO_URL,token);
  if(repo.full_name!==REPOSITORY)throw new Error("Il repository GitHub non è quello previsto.");
  if(!repo.permissions?.push)throw new Error("Il token non dispone dei permessi di scrittura su Regolamento-scolastico.");
  return true;
 }
 async function load(token=null){
  const item=await request(FILE_URL+"?ref="+BRANCH,token);
  if(item.type!=="file"||item.encoding!=="base64"||typeof item.content!=="string"||!item.sha)
   throw new Error("Il regolamento GitHub non è disponibile nel formato atteso.");
  let document;
  try{document=JSON.parse(decoder.decode(base64ToBytes(item.content)));}
  catch{throw new Error("Il contenuto del regolamento GitHub non è un JSON valido.");}
  return {content:document,sha:item.sha};
 }
 async function save(token,document,sha){
  if(!isToken(token))throw new Error("Effettua nuovamente l'accesso a GitHub.");
  if(!/^[a-f0-9]{40}$/i.test(String(sha||"")))throw new Error("Revisione del documento non valida.");
  const file=JSON.stringify(document,null,2)+"\n";
  const result=await request(FILE_URL,token,{
   method:"PUT",
   body:{
    message:"Aggiorna Regolamento Scolastico Nightfall dal pannello di gestione",
    content:bytesToBase64(encoder.encode(file)),
    sha,branch:BRANCH
   }
  });
  const resultSha=result?.content?.sha;
  if(!/^[a-f0-9]{40}$/i.test(resultSha||""))
   throw new Error("GitHub non ha confermato il salvataggio. Controlla la cronologia prima di riprovare.");
  return {ok:true,sha:resultSha};
 }
 function vaultExists(){
  try{return !!localStorage.getItem(VAULT_KEY);}catch{return false;}
 }
 function forget(){
  try{localStorage.removeItem(VAULT_KEY);}catch{}
 }
 async function cryptKey(password,salt){
  const material=await crypto.subtle.importKey("raw",encoder.encode(password),"PBKDF2",false,["deriveKey"]);
  return crypto.subtle.deriveKey(
   {name:"PBKDF2",salt,iterations:ITERATIONS,hash:"SHA-256"},
   material,{name:"AES-GCM",length:256},false,["encrypt","decrypt"]
  );
 }
 async function remember(token,password){
  if(!crypto?.subtle||!crypto.getRandomValues)throw new Error("Questo browser non supporta la protezione del token.");
  if(typeof password!=="string"||password.length<10)
   throw new Error("Per proteggere il token serve una password locale di almeno 10 caratteri.");
  const salt=crypto.getRandomValues(new Uint8Array(16));
  const iv=crypto.getRandomValues(new Uint8Array(12));
  const key=await cryptKey(password,salt);
  const bytes=await crypto.subtle.encrypt({name:"AES-GCM",iv},key,encoder.encode(token));
  try{
   localStorage.setItem(VAULT_KEY,JSON.stringify({
    version:1,salt:bytesToBase64(salt),iv:bytesToBase64(iv),
    data:bytesToBase64(new Uint8Array(bytes))
   }));
  }catch{throw new Error("Impossibile salvare la credenziale cifrata su questo dispositivo.");}
 }
 async function unlock(password){
  let item;
  try{item=JSON.parse(localStorage.getItem(VAULT_KEY)||"null");}catch{item=null;}
  if(!item||item.version!==1)throw new Error("Nessuna credenziale locale salvata.");
  try{
   const key=await cryptKey(password,base64ToBytes(item.salt));
   const bytes=await crypto.subtle.decrypt(
    {name:"AES-GCM",iv:base64ToBytes(item.iv)},key,base64ToBytes(item.data)
   );
   const token=decoder.decode(bytes);
   if(!isToken(token))throw new Error("Invalid token");
   return token;
  }catch{throw new Error("Password locale errata oppure credenziale cifrata non valida.");}
 }
 async function resolve(entered){
  if(vaultExists()&&!isToken(entered))return unlock(entered);
  if(!isToken(entered))throw new Error("Incolla un token GitHub valido.");
  return entered.trim();
 }
 return Object.freeze({load,save,checkAccess,remember,unlock,resolve,vaultExists,forget,isToken,REPOSITORY});
})();
