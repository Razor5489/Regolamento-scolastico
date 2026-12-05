/* Nightfall RP — visitatori totali e visitatori online stimati.
   Online = browser con la pagina attiva negli ultimi 90 secondi.
   Aggiornamento ogni 25 secondi mentre la scheda è visibile. */
(function(){
 'use strict';
 const totalEl=document.getElementById('visitorTotal');
 const onlineEl=document.getElementById('visitorOnline');
 const onlineNote=document.getElementById('visitorOnlineNote');
 const totalNote=document.getElementById('visitorNote');
 if(!totalEl||!onlineEl)return;
 const key='nightfall-regolamento-visitor-v1';
 const format=new Intl.NumberFormat('it-IT');
 const INTERVAL_MS=25000;
 let api='',visitorId=null,busy=false;
 function show(data){
  if(Number.isSafeInteger(data.total)&&data.total>=0){
   totalEl.textContent=format.format(data.total);
  }
  if(Number.isSafeInteger(data.online)&&data.online>=0){
   onlineEl.textContent=format.format(data.online);
   if(onlineNote)onlineNote.textContent='Attivi negli ultimi 90 secondi';
   onlineEl.closest('.visitor-counter')?.classList.add('visitor-ready');
  }
 }
 async function refresh(){
  if(!api||busy||document.visibilityState==='hidden')return;
  busy=true;
  try{
   const options=visitorId?{
    method:'POST',
    headers:{'Content-Type':'application/json'},
    body:JSON.stringify({visitorId}),
    cache:'no-store'
   }:{cache:'no-store'};
   const response=await fetch(api,options);
   if(!response.ok)throw new Error('Conteggio non disponibile');
   show(await response.json());
  }catch{
   // In caso di conflitto in scrittura, almeno il totale e l'ultima
   // presenza conosciuta restano disponibili tramite lettura pubblica.
   try{
    const fallback=await fetch(api,{cache:'no-store'});
    if(!fallback.ok)throw new Error('Dati non disponibili');
    show(await fallback.json());
    if(onlineNote)onlineNote.textContent='Stima degli ultimi 90 secondi';
   }catch{
    if(onlineNote)onlineNote.textContent='Aggiornamento temporaneamente non disponibile';
   }
  }finally{busy=false;}
 }
 async function start(){
  try{
   const response=await fetch('./config.json',{cache:'no-store'});
   if(!response.ok)throw new Error('Configurazione non disponibile');
   const config=await response.json();
   if(typeof config.apiUrl!=='string'||!config.apiUrl.startsWith('https://'))
    throw new Error('Servizio non configurato');
   api=config.apiUrl.replace(/\/+$/,'')+'/api/visitors';
   try{
    visitorId=localStorage.getItem(key);
    if(!visitorId&&globalThis.crypto?.randomUUID){
     visitorId=crypto.randomUUID();
     localStorage.setItem(key,visitorId);
    }
   }catch{
    // Con storage disabilitato la visita è identificata solo durante la sessione.
    if(!visitorId&&globalThis.crypto?.randomUUID)visitorId=crypto.randomUUID();
   }
   await refresh();
   window.setInterval(refresh,INTERVAL_MS);
   document.addEventListener('visibilitychange',()=>{
    if(document.visibilityState==='visible')refresh();
   });
  }catch{
   if(totalNote)totalNote.textContent='Conteggio temporaneamente non disponibile';
   if(onlineNote)onlineNote.textContent='Conteggio temporaneamente non disponibile';
  }
 }
 start();
})();
