'use strict';
/* Contatore visitatori Nightfall — stima dei browser distinti.
   Nessun IP, nome o dato account viene salvato nel contatore.
   L'identificatore casuale rimane nel browser; nell'archivio privato
   viene conservato soltanto il suo hash SHA-256. */
const crypto=require('node:crypto');
const {get,put,BlobPreconditionFailedError}=require('@vercel/blob');
const FILE='nightfall-regolamento/visitatori.json';
const ALLOWED=new Set([
 'https://razor5489.github.io',
 'https://nightfall-regolamento-professori.vercel.app'
]);
const LIMIT=12000;
const ONLINE_WINDOW_MS=90*1000; // browser attivi negli ultimi 90 secondi
const MAX_ACTIVE=4000;
const HEARTBEAT_COALESCE_MS=12*1000;

function cors(req,res){
 const origin=String(req.headers.origin||'');
 res.setHeader('Cache-Control','no-store, max-age=0');
 res.setHeader('Vary','Origin');
 res.setHeader('X-Content-Type-Options','nosniff');
 if(origin&&!ALLOWED.has(origin)){
  res.status(403).json({error:'Origine non autorizzata'});
  return false;
 }
 if(origin){
  res.setHeader('Access-Control-Allow-Origin',origin);
  res.setHeader('Access-Control-Allow-Methods','GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers','Content-Type');
  res.setHeader('Access-Control-Max-Age','7200');
 }
 if(req.method==='OPTIONS'){res.status(204).end();return false;}
 return true;
}
async function readCounter(){
 const item=await get(FILE,{access:'private',useCache:false});
 if(!item||item.statusCode!==200||!item.stream)return {total:0,hashes:[],active:[],etag:null};
 const obj=JSON.parse(await new Response(item.stream).text());
 if(!Number.isSafeInteger(obj.total)||obj.total<0||!Array.isArray(obj.hashes))
  throw new Error('Dati contatore non validi');
 return {
  total:obj.total,
  hashes:obj.hashes.filter(x=>typeof x==='string'&&/^[a-f0-9]{64}$/.test(x)).slice(-LIMIT),
  active:(Array.isArray(obj.active)?obj.active:[])
   .filter(x=>x&&typeof x.h==='string'&&/^[a-f0-9]{64}$/.test(x.h)&&Number.isSafeInteger(x.t))
   .slice(-MAX_ACTIVE),
  etag:item.blob.etag
 };
}
function isConflict(error){
 return error instanceof BlobPreconditionFailedError
  || /already exists|precondition|etag|conflict|overwrite|409|412/i.test(String(error?.message||''));
}
function pause(milliseconds){return new Promise(resolve=>setTimeout(resolve,milliseconds));}
function activeNow(items,now){
 return items.filter(x=>x.t>now-ONLINE_WINDOW_MS&&x.t<=now+2000);
}
function activeTotal(items,now){return new Set(activeNow(items,now).map(x=>x.h)).size;}
function nextCounter(previous,hash,now){
 const active=activeNow(previous.active,now);
 const known=previous.hashes.includes(hash);
 const prior=active.find(x=>x.h===hash);
 if(known&&prior&&now-prior.t<HEARTBEAT_COALESCE_MS)
  return {unchanged:true,total:previous.total,online:activeTotal(active,now),counted:false};
 const nextActive=[...active.filter(x=>x.h!==hash),{h:hash,t:now}].slice(-MAX_ACTIVE);
 return {
  unchanged:false,
  total:previous.total+(known?0:1),
  online:activeTotal(nextActive,now),
  counted:!known,
  next:{
   version:2,
   total:previous.total+(known?0:1),
   hashes:known?previous.hashes:[...previous.hashes,hash].slice(-LIMIT),
   active:nextActive
  }
 };
}
async function register(id){
 const hash=crypto.createHash('sha256').update(id,'utf8').digest('hex');
 // Prefer a compare-and-swap write to avoid losing simultaneous visits.
 for(let attempt=0;attempt<3;attempt++){
  const previous=await readCounter();
  const record=nextCounter(previous,hash,Date.now());
  if(record.unchanged)return {total:record.total,online:record.online,counted:false};
  try{
   const options={
    access:'private',addRandomSuffix:false,allowOverwrite:!!previous.etag,
    contentType:'application/json; charset=utf-8',cacheControlMaxAge:60
   };
   if(previous.etag)options.ifMatch=previous.etag;
   await put(FILE,JSON.stringify(record.next),options);
   return {total:record.total,online:record.online,counted:record.counted};
  }catch(error){
   if(!isConflict(error))throw error;
   await pause(90+attempt*75);
  }
 }
 // Some existing Vercel Blob stores repeatedly reject conditional writes
 // even on uncontended updates. A final unconditional overwrite lets the
 // public counter keep updating. Results remain approximate under races.
 const previous=await readCounter();
 const record=nextCounter(previous,hash,Date.now());
 if(record.unchanged)return {total:record.total,online:record.online,counted:false};
 await put(FILE,JSON.stringify(record.next),{
  access:'private',addRandomSuffix:false,allowOverwrite:true,
  contentType:'application/json; charset=utf-8',cacheControlMaxAge:60
 });
 return {total:record.total,online:record.online,counted:record.counted,approximate:true};
}

module.exports=async function(req,res){
 if(!cors(req,res))return;
 if(!['GET','POST'].includes(req.method))return res.status(405).json({error:'Metodo non consentito'});
 if(!process.env.BLOB_READ_WRITE_TOKEN)return res.status(503).json({error:'Contatore non configurato'});
 try{
  if(req.method==='GET'){
   const data=await readCounter();
   return res.status(200).json({total:data.total,online:activeTotal(data.active,Date.now()),windowSeconds:90,kind:'browser'});
  }
  let body=req.body;
  if(typeof body==='string')try{body=JSON.parse(body)}catch{body=null}
  const id=body?.visitorId;
  // UUID v4 generated locally; not an account identifier.
  if(typeof id!=='string'||!/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i.test(id))
   return res.status(400).json({error:'Identificatore visitatore non valido'});
  const data=await register(id.toLowerCase());
  return res.status(200).json({...data,kind:'browser'});
 }catch(error){
  console.error('Contatore Nightfall:',String(error?.message||error).slice(0,160));
  return res.status(503).json({error:'Contatore temporaneamente non disponibile'});
 }
};
