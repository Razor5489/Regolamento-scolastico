/* Nightfall RP — rich text editor, safe formatted display. No external dependencies. */
"use strict";

const RICH_IDS=[
 "editPageTitle","editPageDescription","editPageKicker","editClosing","editTitle","editChapter",
 "editIntro","editPoints","editOutro","editPreface"
];
const RICH_INLINE=new Map([
 ["B","strong"],["STRONG","strong"],["I","em"],["EM","em"],
 ["U","u"],["S","s"],["STRIKE","s"],["DEL","s"],
 ["SUB","sub"],["SUP","sup"],["MARK","mark"],["CODE","code"],
 ["SPAN","span"],["FONT","span"],["A","a"]
]);
const RICH_DENIED=new Set(["SCRIPT","STYLE","IFRAME","OBJECT","EMBED","SVG","MATH","TEMPLATE","NOSCRIPT","FORM","INPUT","SELECT","TEXTAREA","VIDEO","AUDIO","IMG","LINK","META"]);
const richEditors=new Map();
function richHasTags(value){
 return /<\/?(?:b|strong|i|em|u|s|del|strike|span|font|mark|sub|sup|code|a|br|div|p)\b|&(?:lt|gt|amp|quot|#\d+|#x[0-9a-f]+);/i.test(String(value||""));
}
function richSafeColor(value){
 const v=String(value||"").trim().toLowerCase();
 if(/^#[\da-f]{3,8}$/i.test(v))return v;
 if(/^rgba?\(\s*[\d.,%\s]+\)$/i.test(v)&&v.length<55)return v;
 return "";
}
function richSafeSize(value){
 const v=String(value||"").trim().toLowerCase();
 if(!/^\d{1,2}px$/.test(v))return "";
 const n=parseInt(v,10);
 return n>=11&&n<=32?n+"px":"";
}
function richSanitizeNode(node){
 if(node.nodeType===Node.TEXT_NODE)return document.createTextNode(node.nodeValue||"");
 const fragment=document.createDocumentFragment();
 if(node.nodeType!==Node.ELEMENT_NODE)return fragment;
 const tag=node.tagName.toUpperCase();
 if(RICH_DENIED.has(tag))return fragment;
 if(tag==="BR")return document.createElement("br");
 let result;
 if(tag==="DIV"||tag==="P"){
  result=document.createElement("span");
  // Actual line breaks for contenteditable block elements are preserved on serialization.
 }else if(RICH_INLINE.has(tag)){
  result=document.createElement(RICH_INLINE.get(tag));
 }else{
  result=fragment;
 }
 if(result.nodeType===Node.ELEMENT_NODE&&result.tagName==="SPAN"){
  const color=richSafeColor(node.style?.color||node.getAttribute("color")||"");
  const background=richSafeColor(node.style?.backgroundColor||"");
  let size=richSafeSize(node.style?.fontSize||"");
  if(tag==="FONT"&&!size){
   const f=String(node.getAttribute("size")||"");
   size=({"1":"12px","2":"14px","3":"16px","4":"18px","5":"22px","6":"26px","7":"30px"})[f]||"";
  }
  if(color)result.style.color=color;
  if(background)result.style.backgroundColor=background;
  if(size)result.style.fontSize=size;
  if(/^(bold|[6-9]00)$/.test(node.style?.fontWeight||""))result.style.fontWeight="bold";
  if(node.style?.fontStyle==="italic")result.style.fontStyle="italic";
  const decorations=String(node.style?.textDecorationLine||"");
  if(decorations==="underline"||decorations==="line-through")result.style.textDecorationLine=decorations;
 }
 if(result.nodeType===Node.ELEMENT_NODE&&result.tagName==="A"){
  const href=String(node.getAttribute("href")||"").trim();
  try{
   const url=new URL(href,location.href);
   if(["https:","http:","mailto:"].includes(url.protocol)&&href.length<500){
    result.href=url.href;
    result.target="_blank";
    result.rel="noopener noreferrer";
   }else result=document.createElement("span");
  }catch{result=document.createElement("span");}
 }
 for(const child of node.childNodes)result.append(richSanitizeNode(child));
 return result;
}
function richFragment(value){
 const result=document.createDocumentFragment();
 const raw=String(value??"");
 if(!richHasTags(raw)){
  result.append(document.createTextNode(raw));
  return result;
 }
 const source=new DOMParser().parseFromString("<div>"+raw+"</div>","text/html");
 const root=source.body.firstElementChild||source.body;
 for(const node of root.childNodes){
  result.append(richSanitizeNode(node));
 }
 return result;
}
function richInto(node,value){
 node.replaceChildren(richFragment(value));
 return node;
}
function richEl(tag,className,value){
 const node=element(tag,className);
 richInto(node,value);
 return node;
}
function richPlain(value){
 const wrap=document.createElement("span");
 wrap.append(richFragment(value));
 return wrap.textContent||"";
}
function richNormalizeEditable(surface){
 const out=document.createElement("div");
 function appendChildren(node,parent){
  for(const child of node.childNodes){
   if(child.nodeType===Node.ELEMENT_NODE&&(child.tagName==="DIV"||child.tagName==="P")){
    if(parent.childNodes.length)parent.append(document.createTextNode("\n"));
    appendChildren(child,parent);
   }else{
    parent.append(richSanitizeNode(child));
   }
  }
 }
 appendChildren(surface,out);
 let html=out.innerHTML.replace(/<br\s*\/?>/gi,"\n").replace(/\u00a0/g," ");
 // Empty trailing block created by Enter is a valid new line while editing,
 // but not useful as part of the stored content.
 html=html.replace(/\n{3,}/g,"\n\n");
 return html;
}
function richSelectionInside(surface){
 const selection=window.getSelection();
 return !!(selection&&selection.rangeCount&&surface.contains(selection.anchorNode)&&surface.contains(selection.focusNode));
}
function richEditorFor(id){
 const input=$(id);
 if(!input||richEditors.has(id))return;
 const label=input.closest("label");
 if(!label)return;
 const limit=id==="editTitle"?200:id==="editPageTitle"?200:id==="editPageKicker"?250:id==="editChapter"?160:id==="editPageDescription"?900:id==="editIntro"?2900:id==="editOutro"?2900:id==="editClosing"?1000:id==="editPreface"?2200:6000;
 input.required=false;
 input.classList.add("rich-source");
 const host=document.createElement("div");host.className="rich-field";host.dataset.field=id;
 const toolbar=document.createElement("div");
 toolbar.className="rich-toolbar";
 toolbar.setAttribute("role","toolbar");
 toolbar.setAttribute("aria-label","Formattazione del testo");
 const surface=document.createElement("div");
 surface.className="rich-surface";
 surface.contentEditable="true";
 surface.setAttribute("role","textbox");
 surface.setAttribute("aria-label","Modifica "+(label.querySelector("span")?.textContent||id));
 surface.setAttribute("aria-multiline",(id==="editTitle"||id==="editPageTitle"||id==="editPageKicker"||id==="editChapter")?"false":"true");
 surface.spellcheck=true;
 surface.dataset.placeholder=id==="editPoints"?"Scrivi un paragrafo per ogni riga…":"Scrivi qui il testo…";
 let savedRange=null;
 function saveSelection(){
  if(richSelectionInside(surface))savedRange=window.getSelection().getRangeAt(0).cloneRange();
 }
 function restoreSelection(){
  surface.focus();
  if(savedRange&&surface.contains(savedRange.startContainer)&&surface.contains(savedRange.endContainer)){
   const selection=window.getSelection();
   selection.removeAllRanges();selection.addRange(savedRange);
  }
 }
 function update(){
  const value=richNormalizeEditable(surface);
  input.value=value;
  input.dispatchEvent(new Event("input",{bubbles:true}));
  counter.textContent=richPlain(value).length+" caratteri";
  counter.classList.toggle("rich-overlimit",value.length>limit);
  if(value.length>limit)counter.title="Il testo formattato supera la lunghezza consigliata: riduci il contenuto prima di salvare.";
  else counter.title="";
 }
 function apply(command,value){
  restoreSelection();
  document.execCommand(command,false,value??null);
  saveSelection();
  update();
 }
 function control(labelText,tooltip,callback,cls=""){
  const b=document.createElement("button");
  b.type="button";b.className="rich-tool "+cls;b.textContent=labelText;b.title=tooltip;
  b.setAttribute("aria-label",tooltip);
  b.addEventListener("mousedown",event=>event.preventDefault());
  b.addEventListener("click",callback);
  toolbar.append(b);return b;
 }
 control("B","Grassetto (Ctrl+B)",()=>apply("bold"),"rich-bold");
 control("I","Corsivo (Ctrl+I)",()=>apply("italic"),"rich-italic");
 control("U","Sottolineato (Ctrl+U)",()=>apply("underline"),"rich-underline");
 control("S","Barrato",()=>apply("strikeThrough"),"rich-strike");
 const divider=document.createElement("span");divider.className="rich-divider";toolbar.append(divider);
 function colorControl(name,initial,cmd,title){
  const wrap=document.createElement("label");wrap.className="rich-color";
  wrap.title=title;wrap.setAttribute("aria-label",title);
  const marker=document.createElement("span");marker.textContent=name;
  const color=document.createElement("input");color.type="color";color.value=initial;
  color.setAttribute("aria-label",title);
  color.addEventListener("pointerdown",saveSelection);
  color.addEventListener("focus",()=>{if(richSelectionInside(surface))saveSelection();});
  color.addEventListener("input",()=>apply(cmd,color.value));
  wrap.append(marker,color);toolbar.append(wrap);
 }
 colorControl("A","#23533f","foreColor","Colore del testo selezionato");
 colorControl("▰","#fff1a4","hiliteColor","Evidenziazione del testo selezionato");
 const size=document.createElement("select");
 size.className="rich-size";size.title="Dimensione del testo";
 size.setAttribute("aria-label","Dimensione testo");
 for(const [labelText,code] of [["Dimensione",""],["Piccolo","2"],["Normale","3"],["Grande","4"],["Titolo","5"]]){
  const option=document.createElement("option");option.value=code;option.textContent=labelText;size.append(option);
 }
 size.addEventListener("pointerdown",saveSelection);
 size.addEventListener("change",()=>{if(size.value)apply("fontSize",size.value);size.value="";});
 toolbar.append(size);
 control("Tx","Rimuovi la formattazione dal testo selezionato",()=>apply("removeFormat"),"rich-clear");
 const editorLine=document.createElement("div");editorLine.className="rich-surface-wrap";
 editorLine.append(surface);
 const counter=document.createElement("small");counter.className="rich-counter";
 host.append(toolbar,editorLine,counter);
 label.insertAdjacentElement("afterend",host);
 surface.addEventListener("input",()=>{saveSelection();update();});
 surface.addEventListener("keyup",saveSelection);
 surface.addEventListener("mouseup",saveSelection);
 surface.addEventListener("paste",event=>{
  event.preventDefault();
  const text=event.clipboardData?.getData("text/plain")||"";
  document.execCommand("insertText",false,text);
  update();
 });
 if(["editTitle","editPageTitle","editPageKicker","editChapter"].includes(id)){
  surface.addEventListener("keydown",event=>{if(event.key==="Enter")event.preventDefault();});
 }
 // For section keyboard shortcuts, the existing listener is on the form.
 richEditors.set(id,{
  input,surface,sync(){
   if(document.activeElement===surface&&input.value===richNormalizeEditable(surface))return;
   richInto(surface,input.value);
   counter.textContent=richPlain(input.value).length+" caratteri";
   counter.classList.toggle("rich-overlimit",input.value.length>limit);
   savedRange=null;
  },
  focus(){surface.focus()}
 });
}
function richSyncAll(){
 for(const value of richEditors.values())value.sync();
}
for(const id of RICH_IDS)richEditorFor(id);
// Use existing workflows; only synchronize presentation after a programmatic
// assignment of the original fields.
const richOriginalFillEditor=fillEditor;
fillEditor=function(...args){const result=richOriginalFillEditor(...args);richSyncAll();return result;};
const richOriginalList=renderEditorList;
renderEditorList=function(...args){const result=richOriginalList(...args);richSyncAll();return result;};
const richOriginalReset=resetSectionForm;
resetSectionForm=function(...args){const result=richOriginalReset(...args);richSyncAll();return result;};
const richOriginalRender=render;
render=function(...args){return richOriginalRender(...args);};
const richOriginalAppend=appendBlocks;
appendBlocks=function(target,value,className=""){
 if(!value)return;
 for(const part of String(value).split(/\n\s*\n/).filter(Boolean)){
  const lines=part.split(/\n• /);
  for(const line of lines){
   const cleaned=line.trim().replace(/^[•\-]\s*/,"");
   if(cleaned)target.append(richEl("p",className+" text-paragraph",cleaned));
  }
 }
};
$("previewBtn").addEventListener("click",()=>richSyncAll());
richSyncAll();
