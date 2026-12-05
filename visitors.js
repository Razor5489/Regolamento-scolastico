/* Contatore visitatori Nightfall: conteggio indicativo di browser distinti.
   Questo codice non richiede cookie e non comunica IP o dati personali. */
(function(){
 'use strict';
 const display=document.getElementById('visitorTotal');
 const note=document.getElementById('visitorNote');
 if(!display)return;
 const key='nightfall-regolamento-visitor-v1';
 const format=new Intl.NumberFormat('it-IT');
 function show(total){
  if(Number.isSafeInteger(total)&&total>=0){
   display.textContent=format.format(total);
   display.closest('.visitor-counter')?.classList.add('visitor-ready');
  }
 }
 async function start(){
  try{
   const response=await fetch('./config.json',{cache:'no-store'});
   if(!response.ok)throw new Error('Config non disponibile');
   const config=await response.json();
   if(typeof config.apiUrl!=='string'||!config.apiUrl.startsWith('https://'))throw new Error('Endpoint non configurato');
   const api=config.apiUrl.replace(/\/+$/,'')+'/api/visitors';
   const first=await fetch(api,{cache:'no-store'});
   if(!first.ok)throw new Error('Contatore non disponibile');
   show((await first.json()).total);
   let id;
   try{
    id=localStorage.getItem(key);
    if(!id&&globalThis.crypto?.randomUUID){
     id=crypto.randomUUID();
     localStorage.setItem(key,id);
    }
   }catch{/* Se lo storage è bloccato, mostriamo solo il totale. */}
   if(!id)return;
   const update=await fetch(api,{
    method:'POST',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({visitorId:id}),cache:'no-store'
   });
   if(update.ok)show((await update.json()).total);
  }catch{
   if(note)note.textContent='Conteggio temporaneamente non disponibile';
   if(display.textContent==='—')display.textContent='—';
  }
 }
 start();
})();
