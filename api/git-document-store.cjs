'use strict';
// Modulo di migrazione PREPARATO ma NON attivato: il documento Vercel Blob
// deve essere recuperato e verificato prima di usare questa sorgente.
const {validate}=require('./_shared.cjs');
const URL='https://api.github.com/repos/Razor5489/Regolamento-scolastico/contents/regolamento.json';
const BLOB_SOURCE='nightfall-regolamento/regolamento-scolastico.json';
const HEADERS={
 'Accept':'application/vnd.github+json',
 'X-GitHub-Api-Version':'2022-11-28',
 'User-Agent':'nightfall-school-document-manager'
};
const isRestored=doc=>Boolean(doc?.recovery?.source==='vercel-blob'
 && doc?.recovery?.path===BLOB_SOURCE && doc?.recovery?.verified===true);

async function callGithub(method='GET',payload){
 const token=process.env.GITHUB_TOKEN;
 if(method!=='GET'&&!token)throw new Error('Il token GitHub per il salvataggio non è configurato.');
 const response=await fetch(URL+(method==='GET'?'?ref=main':''),{
  method,
  headers:{...HEADERS,...(token?{Authorization:'Bearer '+token}:{}),
   ...(payload?{'Content-Type':'application/json'}:{})},
  body:payload?JSON.stringify(payload):undefined,
  cache:'no-store'
 });
 const data=await response.json().catch(()=>({}));
 return {status:response.status,ok:response.ok,data};
}
async function readDocument(){
 const response=await callGithub();
 if(!response.ok)throw new Error('Impossibile leggere il regolamento dal repository GitHub.');
 const data=response.data;
 if(typeof data.sha!=='string'||!data.content||data.encoding!=='base64')
  throw new Error('Il file GitHub non ha la struttura attesa.');
 const raw=Buffer.from(data.content.replace(/\s+/g,''),'base64').toString('utf8');
 const document=JSON.parse(raw);
 if(!validate(document))throw new Error('Il regolamento presente su GitHub non è valido.');
 if(!isRestored(document)){
  throw new Error('Migrazione bloccata: la versione aggiornata Vercel Blob non è ancora stata recuperata.');
 }
 return {document,sha:data.sha};
}
async function saveDocument(document,expectedSha){
 if(!validate(document))return {error:'Il documento non supera il controllo di validità.',status:400};
 if(!isRestored(document))return {error:'Manca il documento originale recuperato da Vercel.',status:409};
 if(typeof expectedSha!=='string'||!/^[a-f0-9]{40}$/i.test(expectedSha))
  return {error:'Identificatore di versione GitHub non valido.',status:400};
 if(!process.env.GITHUB_TOKEN)
  return {error:'Token GitHub non configurato per la pubblicazione.',status:503};
 const current=await callGithub();
 if(!current.ok)return {error:'Impossibile verificare il regolamento prima del salvataggio.',status:503};
 if(current.data.sha!==expectedSha)
  return {error:'Il regolamento è stato aggiornato da un’altra persona. Ricarica prima di pubblicare.',status:409};
 const cleanDocument={...document,pages:document.pages.filter(p=>p.id!=='linee-guida')};
 const result=await callGithub('PUT',{
  message:'Aggiorna Regolamento Scolastico da pannello protetto Nightfall',
  content:Buffer.from(JSON.stringify(cleanDocument,null,2)+'\n','utf8').toString('base64'),
  sha:expectedSha,
  branch:'main'
 });
 if(!result.ok){
  if([409,422].includes(result.status))return {error:'Il regolamento è stato aggiornato contemporaneamente: ricarica e riprova.',status:409};
  return {error:'GitHub non ha accettato il salvataggio: verifica i permessi del token.',status:503};
 }
 return {sha:result.data.content?.sha};
}
module.exports={readDocument,saveDocument};
