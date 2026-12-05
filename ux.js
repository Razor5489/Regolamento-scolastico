/* Nightfall RP — miglioramenti lettura e gestione. Conserva dati e autenticazione esistenti. */
"use strict";
const uxOpenStates = new Map();
let uxFormSnapshot = "";
let uxPrintSnapshot = [];
const uxFields = ["editIcon","editTitle","editChapter","editIntro","editPoints","editOutro"];
function uxFingerprint(){return JSON.stringify(uxFields.map(id=>$(id).value));}
function uxCaptureForm(){uxFormSnapshot=uxFingerprint();}
function uxFormChanged(){return uxFingerprint()!==uxFormSnapshot;}
function uxConfirmAbandon(){
 return !uxFormChanged() || confirm("Hai modifiche all'articolo non salvate nella bozza. Vuoi abbandonarle?");
}
refreshDraft = function(){
 const changed=!!dirty();
 $("draftBanner").hidden=!changed;
 const dot=element("span","status-dot"+(changed?" dirty":""));
 $("dirtyLabel").replaceChildren(dot,document.createTextNode(changed?" Modifiche non ancora pubblicate":" Tutto pubblicato"));
 $("publishBtn").disabled=busy||!changed;
 return changed;
};
render = function(){
 if(!state)return;
 const page=pageById(activePage),school=activePage==="regolamento-scolastico";
 $("loading").hidden=true;$("intro").hidden=false;
 $("introLabel").textContent=school?"Premessa · Presidenza di Hogwarts":"Premessa · Direzione Scolastica";
 richInto($("preface"),(school?page.preface:state.preface)||"");
 for(const id of ["regolamento","linee-guida","regolamento-scolastico"])
  $("tab-"+id).setAttribute("aria-selected",String(activePage===id));
 richInto($("pageKicker"),page.kicker||"");
 richInto($("pageTitle"),page.title);
 richInto($("pageDescription"),page.description||"");
 richInto($("closingQuote"),school?(page.closing||"Per Hogwarts e per la sicurezza della sua comunità."):"«Un buon professore non è soltanto colui che insegna, ma colui che crea opportunità di Roleplay per gli altri.»");
 const query=$("search").value.trim().toLocaleLowerCase("it");
 const matches=page.sections.map((section,index)=>({section,index})).filter(({section})=>
  richPlain([section.chapter||"",section.title,section.intro,section.outro||"",...section.points].join(" ")).toLocaleLowerCase("it").includes(query));
 $("sections").replaceChildren();$("tocLinks").replaceChildren();$("documentMeta").replaceChildren();
 const articleTotal=school?page.sections.filter(s=>/^Art\.\s*\d+/i.test(richPlain(s.title))).length:page.sections.length;
 const chapters=school?new Set(page.sections.map(s=>s.chapter||"Altre disposizioni")).size:0;
 const chips=[school?articleTotal+" articoli":articleTotal+" sezioni"];
 if(school)chips.push(chapters+" capitoli");
 if(state.updatedAt&&/^\d{4}-\d{2}-\d{2}$/.test(state.updatedAt)){
  const [year,month,day]=state.updatedAt.split("-");
  chips.push("Aggiornato il "+day+"/"+month+"/"+year);
 }
 for(const item of chips)$("documentMeta").append(element("span","",item));
 let lastChapter="";
 for(const {section,index} of matches){
  const anchor="sezione-"+section.id;
  if(school&&(section.chapter||"")!==lastChapter){
   lastChapter=section.chapter||"Altre disposizioni";
   const chapterAnchor="capitolo-"+section.id;
   const group=element("div","chapter-division");
   group.id=chapterAnchor;
   group.append(richEl("h3","",lastChapter));
   $("sections").append(group);
   const nav=element("a");
   nav.href="#"+chapterAnchor;
   nav.textContent=richPlain(lastChapter);
   $("tocLinks").append(nav);
  }
  if(!school){
   const nav=element("a");
   nav.href="#"+anchor;
   nav.append(element("em","",roman(index+1)),document.createTextNode(richPlain(section.title)));
   $("tocLinks").append(nav);
  }
  const card=element("details","section-card");
  card.id=anchor;
  const key=activePage+":"+section.id;
  card.open=!!query || (uxOpenStates.has(key)?uxOpenStates.get(key):(!school||index<3));
  card.addEventListener("toggle",()=>uxOpenStates.set(key,card.open));
  const top=element("summary","section-top");
  top.setAttribute("aria-label","Apri o chiudi "+richPlain(section.title));
  top.append(element("span","section-icon",section.icon||"📜"));
  const heading=element("div","section-heading");
  heading.append(element("div","section-number",school?"Articolo · Hogwarts":"Sezione "+roman(index+1)));
  heading.append(richEl("h3","",section.title));
  const teaser=richPlain(section.intro||section.points[0]||"").replace(/\s+/g," ").trim();
  if(teaser)heading.append(element("p","section-teaser",teaser.length>150?teaser.slice(0,148)+"…":teaser));
  top.append(heading,element("span","section-chevron","⌄"));
  const inner=element("div","section-inner");
  if(school){
   const body=element("div","article-body");
   appendBlocks(body,section.intro);
   if(section.points.length){
    for(const point of section.points)appendBlocks(body,point,"text-paragraph");
   }
   if(section.outro)appendBlocks(body,section.outro,"postscript");
   inner.append(body);
  }else{
   if(section.intro)inner.append(richEl("p","summary",section.intro));
   if(section.points.length){
    for(const point of section.points)appendBlocks(inner,point,"text-paragraph");
   }
  }
  card.append(top,inner);
  $("sections").append(card);
 }
 if(!matches.length)$("sections").append(element("div","empty","Nessun risultato. Prova con un altro articolo, argomento o parola."));
 $("sectionCount").textContent=(query?matches.length+" risultati su "+page.sections.length:page.sections.length+" voci");
 $("expandAllBtn").disabled=matches.length===0;
 $("collapseAllBtn").disabled=matches.length===0;
 refreshDraft();
};
resetSectionForm = function(){
 editingId=null;
 $("sectionForm").reset();
 $("formHeading").textContent="3 · Nuovo articolo o sezione";
 $("formHint").textContent="Inserisci un nuovo articolo oppure selezionane uno dall’elenco a sinistra.";
 $("saveSection").textContent="Aggiungi alla bozza";
 uxCaptureForm();
};
fillEditor = function(){
 const page=pageById(editorPage);
 $("editorPage").value=editorPage;
 $("editPageTitle").value=page.title;
 $("editPageDescription").value=page.description||"";
 $("editPageKicker").value=page.kicker||"";
 $("editPreface").value=(editorPage==="regolamento-scolastico"?page.preface:state.preface)||"";
 $("closingField").hidden=editorPage!=="regolamento-scolastico";
 $("editClosing").value=page.closing||"";
 $("chapterField").hidden=editorPage!=="regolamento-scolastico";
 $("outroField").hidden=editorPage!=="regolamento-scolastico";
 $("editPoints").required=editorPage!=="regolamento-scolastico";
 $("newSection").textContent=editorPage==="regolamento-scolastico"?"+ Nuovo articolo":"+ Nuova sezione";
 $("chapterOptions").replaceChildren();
 for(const chapter of [...new Set((page.sections||[]).map(s=>s.chapter).filter(Boolean))]){
  const option=element("option");
  option.value=chapter;
  $("chapterOptions").append(option);
 }
 $("editorSearch").value="";
 resetSectionForm();
 renderEditorList();
 refreshDraft();
};
renderEditorList = function(){
 if(!state)return;
 const page=pageById(editorPage);
 const list=$("editorList");
 const search=$("editorSearch").value.trim().toLocaleLowerCase("it");
 list.replaceChildren();
 const matches=page.sections.map((section,index)=>({section,index}))
  .filter(({section})=>richPlain([section.title,section.intro,section.chapter||"",...section.points].join(" ")).toLocaleLowerCase("it").includes(search));
 $("editorCount").textContent=matches.length+" su "+page.sections.length+" voci"+(search?" trovate":"");
 let chapter="";
 for(const {section,index} of matches){
  if(editorPage==="regolamento-scolastico"&&section.chapter!==chapter){
   chapter=section.chapter||"Altri articoli";
   list.append(richEl("div","editor-list-group",chapter));
  }
  const row=element("div","editor-row"+(section.id===editingId?" active":""));
  const name=element("div");
  name.append(richEl("strong","",section.title));
  name.append(richEl("small","",section.chapter||("Sezione "+(index+1)+" · "+section.points.length+" paragrafi")));
  const buttons=element("div","mini-actions");
  const edit=element("button","","Modifica");
  const duplicate=element("button","","Duplica");
  const up=element("button","","↑");
  const down=element("button","","↓");
  const remove=element("button","danger-mini","Elimina");
  for(const button of [edit,duplicate,up,down,remove])button.type="button";
  up.disabled=index===0;down.disabled=index===page.sections.length-1;
  up.title="Sposta sopra";down.title="Sposta sotto";
  up.setAttribute("aria-label","Sposta sopra "+richPlain(section.title));
  down.setAttribute("aria-label","Sposta sotto "+richPlain(section.title));
  edit.onclick=()=>{
   if(!uxConfirmAbandon())return;
   editingId=section.id;
   $("editIcon").value=section.icon||"";
   $("editTitle").value=section.title;
   $("editIntro").value=section.intro||"";
   $("editChapter").value=section.chapter||"";
   $("editOutro").value=section.outro||"";
   $("editPoints").value=section.points.join("\n");
   $("formHeading").textContent="3 · Modifica articolo o sezione";
   $("formHint").textContent="Stai modificando «"+richPlain(section.title)+"». Salva nella bozza prima di pubblicare.";
   $("saveSection").textContent="Salva modifiche nella bozza";
   uxCaptureForm();
   renderEditorList();
   $("sectionForm").scrollIntoView({behavior:"smooth",block:"nearest"});
   $("editTitle").focus({preventScroll:true});
  };
  duplicate.onclick=()=>{
   if(!uxConfirmAbandon())return;
   const copy=clone(section);
   copy.id="copy-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7);
   copy.title=section.title+" (copia)";
   page.sections.splice(index+1,0,copy);
   resetSectionForm();
   renderEditorList();render();
   setStatus("Una copia dell’articolo è stata aggiunta alla bozza.");
  };
  up.onclick=()=>moveSection(index,-1);
  down.onclick=()=>moveSection(index,1);
  remove.onclick=()=>{
   if(!uxConfirmAbandon())return;
   if(!confirm("Eliminare «"+richPlain(section.title)+"» dalla bozza?"))return;
   page.sections.splice(index,1);
   if(editingId===section.id)resetSectionForm();
   renderEditorList();render();
   setStatus("Voce eliminata dalla bozza. Pubblica solo quando hai verificato le modifiche.");
  };
  buttons.append(edit,duplicate,up,down,remove);
  row.append(name,buttons);
  list.append(row);
 }
 if(!matches.length)list.append(element("p","editor-empty","Nessun articolo trovato. Prova un'altra ricerca."));
};
moveSection = function(index,direction){
 if(!uxConfirmAbandon())return;
 const sections=pageById(editorPage).sections;
 const j=index+direction;
 if(j<0||j>=sections.length)return;
 [sections[index],sections[j]]=[sections[j],sections[index]];
 renderEditorList();render();setStatus("Ordine modificato nella bozza.");
};
$("search").oninput=render;
$("expandAllBtn").onclick=()=>{
 for(const card of document.querySelectorAll("#sections details.section-card")){
  card.open=true;uxOpenStates.set(activePage+":"+card.id.replace(/^sezione-/,""),true);
 }
};
$("collapseAllBtn").onclick=()=>{
 for(const card of document.querySelectorAll("#sections details.section-card")){
  card.open=false;uxOpenStates.set(activePage+":"+card.id.replace(/^sezione-/,""),false);
 }
};
$("editorSearch").oninput=renderEditorList;
$("closeAdmin").onclick=()=>{if(uxConfirmAbandon())$("adminDialog").close();};
$("adminDialog").addEventListener("cancel",event=>{if(!uxConfirmAbandon())event.preventDefault();});
$("editorPage").onchange=()=>{
 if(!uxConfirmAbandon()){$("editorPage").value=editorPage;return;}
 editorPage=$("editorPage").value;fillEditor();setStatus("");
};
$("newSection").onclick=()=>{
 if(!uxConfirmAbandon())return;
 resetSectionForm();renderEditorList();$("editTitle").focus();
};
$("cancelSection").onclick=()=>{
 if(!uxConfirmAbandon())return;
 resetSectionForm();renderEditorList();setStatus("Modifica dell’articolo annullata.");
};
$("sectionForm").onsubmit=event=>{
 event.preventDefault();
 const title=$("editTitle").value.trim();
 const points=$("editPoints").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
 if(!richPlain(title).trim()||(editorPage!=="regolamento-scolastico"&&!points.length)){
  setStatus("Inserisci un titolo e almeno un punto per questa sezione.");return;
 }
 if(points.some(v=>v.length>1800)){
  setStatus("Una regola è troppo lunga: massimo 1800 caratteri per voce.");return;
 }
 const page=pageById(editorPage);
 const original=editingId?page.sections.find(s=>s.id===editingId):null;
 if(editingId&&!original){setStatus("L’articolo non è più disponibile. Ricarica il documento.");return;}
 const item={...(original||{}),
  id:editingId||("cap-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,7)),
  icon:$("editIcon").value.trim()||"📜",
  title,intro:$("editIntro").value.trim(),points};
 if(editorPage==="regolamento-scolastico"){
  item.chapter=$("editChapter").value.trim()||"Altre disposizioni";
  item.outro=$("editOutro").value.trim();
 }
 if(editingId){
  const at=page.sections.findIndex(s=>s.id===editingId);
  page.sections[at]=item;
 }else page.sections.push(item);
 resetSectionForm();renderEditorList();render();
 setStatus("Articolo salvato nella bozza. Premi «Pubblica online» quando hai completato le modifiche.");
};
const uxOldPublish=$("publishBtn").onclick;
$("publishBtn").onclick=async event=>{
 if(uxFormChanged()){
  setStatus("Prima di pubblicare, salva l’articolo che stai modificando nella bozza.");
  $("editTitle").focus();return;
 }
 try{return await uxOldPublish.call($("publishBtn"),event);}
 finally{refreshDraft();}
};
$("previewBtn").onclick=()=>{
 if(!uxConfirmAbandon())return;
 activePage=editorPage;render();$("adminDialog").close();
 window.scrollTo({top:0,behavior:"smooth"});
};
$("sectionForm").addEventListener("keydown",event=>{
 if((event.ctrlKey||event.metaKey)&&event.key==="Enter"){
  event.preventDefault();$("sectionForm").requestSubmit();
 }
});
window.addEventListener("beforeunload",event=>{
 if(uxFormChanged()){event.preventDefault();event.returnValue="";}
});
window.addEventListener("beforeprint",()=>{
 uxPrintSnapshot=[...document.querySelectorAll("#sections details.section-card")].map(card=>({card,open:card.open}));
 for(const item of uxPrintSnapshot)item.card.open=true;
});
window.addEventListener("afterprint",()=>{
 for(const item of uxPrintSnapshot)item.card.open=item.open;
 uxPrintSnapshot=[];
});
uxCaptureForm();
