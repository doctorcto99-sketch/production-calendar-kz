// Local display preferences. Never part of salary or schedule history.
const key = "calendar-kz-palette-v1";
const labels = {
  work:"Работа", off:"Выходной", rest:"Межвахта", travel:"Дорога",
  training:"Обучение", vacation:"Отпуск", sick:"Больничный", holiday:"Праздник",
  note:"Заметка", alert:"Напоминание", edit:"Изменение", transfer:"Перенос", other:"Другое"
};
const codes = {training:"У", vacation:"О", sick:"Б", travel:"Д", other:"+", transfer:"↔", rest:"М"};
const presets = {
  "Классическая":"169c81 98a8bb 8599df eeaa20 9563dd 09b7d5 e75180 f35821 124ebb 882ca4 14334e b38bb7 ab976d",
  "Яркая":"00bc65 7da8d0 9882ff ffbc00 b238fc 00c9f1 ff1769 ff4300 073fd9 a20067 183050 d58950 988c78",
  "Пастельная":"69c3aa b0bac9 b1a0db e7bc64 bd8bd4 74c5ec f18ba2 f67951 36549c a33860 263e54 d1aa92 b5af96",
  "Контрастная":"00884b a6b0bd 205eec fdb300 8513cf 00c9cb ff2466 f63800 08229b a40050 080816 b78a46 958e8a",
  "Полярная":"0585af 8498ac 505eb7 d6a048 7b50d2 06d7c1 d855a5 f24b38 073694 8c2174 002a47 9889a5 968b7f",
  "Тёплая":"899924 beaaa3 9994cc eb9a14 aa60a9 2fafb5 d7425b df500d 433970 960c57 502623 c39363 9e8761",
  "Спокойная":"538c7b a4acb2 798fb8 c69841 9476ad 5aacba c17085 d36737 315d86 873f6e 154543 ae9787 7c7e63",
  "Синий и охра":"0072b2 b2b2b2 7570b3 e69f00 cc79a7 56b4e9 009e73 d55e00 004d83 92265e 202020 f0cf49 88734e"
};
const $ = id => document.getElementById(id);
const keys = Object.keys(labels);
const valid = v => typeof v==="string" && /^#[0-9a-f]{6}$/i.test(v);
function colors(name) {
  const values=presets[name].split(" ");
  return Object.fromEntries(keys.map((k,i)=>[k,"#"+values[i]]));
}
const first=Object.keys(presets)[0];
function read(){
  try {
    const v=JSON.parse(localStorage.getItem(key));
    if(v?.version===1 && (v.scheme==="custom"||Object.hasOwn(presets,v.scheme)) &&
      keys.every(k=>valid(v.custom?.[k]))) return v;
  } catch {}
  return {version:1, scheme:first, custom:colors(first)};
}
let saved=read(), draft;
const chosen = v=>v.scheme==="custom"?v.custom:colors(v.scheme);
const rgb = hex => hex.slice(1).match(/../g).map(x=>parseInt(x,16));
const mix = (a,b,t)=>a.map((n,i)=>Math.round(n*(1-t)+b[i]*t));
function luminance(c) {
  return c.reduce((s,n,i)=>{
    const x=n/255;
    return s+[.2126,.7152,.0722][i]*(x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
  },0);
}
const white=[255,255,255], ink=[12,27,40];
function contrast(c,bg,fg){
  const v=luminance(bg)+.05;
  for(let i=0;i<=20;i++){
    const x=mix(c,fg,i/20), ratio=(luminance(x)+.05)/v;
    if(Math.max(ratio,1/ratio)>=4.5)return x;
  }
  return fg;
}
// Variables are scoped to calendar colours, so switching theme needs no JS repaint.
function paint(root,v) {
  const map={...chosen(v),unknown:"#949494"};
  for(const [k,hex] of Object.entries(map)){
    for(const theme of ["light","dark"]){
      const dark=theme==="dark", fg=dark?white:ink;
      const bg=mix(rgb(hex),dark?ink:white,dark?.64:.68);
      const set=(prop,c)=>root.style.setProperty("--"+k+"-"+theme+"-"+prop,"rgb("+c.join(",")+")");
      set("fill",bg);
      for(const name of ["note","alert","edit","holiday","travel"])
        set(name,contrast(rgb(map[name]),bg,fg));
    }
  }
}
function icon(k){
  const svg=document.createElementNS("http://www.w3.org/2000/svg","svg");
  svg.setAttribute("viewBox","0 0 16 16");
  const path=document.createElementNS(svg.namespaceURI,"path");
  path.setAttribute("d",k==="note"?"M2 1h12v9l-5 5H2z M4 4v1.6h8V4z M4 7v1.6h6V7z M9 10v3l3-3z":"M1 12l2-3V6a5 5 0 0 1 4-5h2a5 5 0 0 1 4 5v3l2 3z M6 13h4a2 2 0 0 1-4 0");
  path.setAttribute("fill-rule","evenodd");
  svg.append(path);
  return svg;
}
function tile(el,kind,flags){
  el.dataset.kind=kind;
  for(const theme of ["light","dark"])
    for(const prop of ["fill",...flags])
      el.style.setProperty("--"+theme+"-"+prop,"var(--"+kind+"-"+theme+"-"+prop+")");
  for(const f of flags){
    const node=["note","alert"].includes(f)?icon(f):document.createElement("b");
    node.classList.add("flag",f);
    node.setAttribute("aria-hidden","true");
    el.append(node);
  }
}
export function mark(el,i,mode,key,h){
  const d=h.days[key], fact=h.worked[key];
  const road=i.travel==="out"?"Н":i.travel==="back"?"С":"";
  const kind=i.noSchedule?"unknown":road && i.kind==="off"?"travel":codes[d?.status]?d.status:
    i.kind==="off"&&mode==="shift"&&d?.status!=="off"?"rest":i.kind;
  const flags=[];
  if(i.holiday||i.kind==="holiday"||h.holidayManual[key])flags.push("holiday");
  if(road)flags.push("travel");
  if(d?.note)flags.push("note");
  if(d?.reminder)flags.push("alert");
  if(d||fact!=null||h.travelManual[key]!=null||h.holidayManual[key])flags.push("edit");
  tile(el,kind,flags);
  const badge=[road||codes[kind]||(kind==="unknown"?"?":""),fact!=null?fact+"ч":""].filter(Boolean).join(" ");
  if(badge)el.dataset.badge=badge;
  if(!d?.note&&!d?.reminder&&(road||codes[kind]))el.dataset.short=road||codes[kind];
  const desc=[labels[kind]||i.label,...flags.map(f=>labels[f]),fact!=null?"Факт "+fact+" ч":""];
  el.title=[...new Set(desc.filter(Boolean))].join(" · ");
  if(el.hasAttribute("aria-label")) el.setAttribute("aria-label",el.getAttribute("aria-label")+", "+el.title);
}
export function legend(root){
  $("legend").replaceChildren();
  for(const [k,label] of Object.entries({...labels,unknown:"Нет данных"})){
    const base=root.querySelector('[data-kind="'+k+'"]'), flag=root.querySelector(".flag."+k);
    if(!base&&!flag)continue;
    const s=document.createElement("span"), dot=document.createElement("i");
    tile(dot,base?k:"off",flag?[k]:[]);
    s.append(dot,document.createTextNode((codes[k]?codes[k]+" · ":"")+label));
    $("legend").append(s);
  }
}
function preview(){
  paint($("palettePreview"),draft);
  $("paletteFields").hidden=draft.scheme!=="custom";
  $("paletteStatus").textContent="";
  for(const k of keys){
    $("hex-"+k).removeAttribute("aria-invalid");
    $("hex-"+k).value=draft.custom[k];
    $("color-"+k).value=draft.custom[k];
  }
}
export function openPalette(){
  draft={...saved,custom:{...saved.custom}};
  $("paletteSelect").value=draft.scheme;
  preview();
}
const accentKey="calendar-kz-accent-hex";
function displayAccent(hex){
  for(const name of ["accent","hero1","hero2"]) {
    const style=document.documentElement.style;
    if(!valid(hex))style.removeProperty("--"+name);
    else style.setProperty("--"+name,"rgb("+contrast(rgb(hex),white,ink).join(",")+")");
  }
}
export function restoreAccent(){
  let hex;
  try{hex=localStorage.getItem(accentKey)}catch{}
  $("accentOwn").checked=valid(hex);
  $("accentHex").value=valid(hex)?hex:"#16517e";
  $("accentOwn").onchange();
}
export function saveAccent(){
  const hex=$("accentOwn").checked?$("accentHex").value:"";
  try{
    if(valid(hex)) localStorage.setItem(accentKey,hex);
    else localStorage.removeItem(accentKey);
  }catch{}
  restoreAccent();
}
export function paletteValid(){
  if(draft.scheme!=="custom")return true;
  const invalid=keys.find(k=>!valid($("hex-"+k).value));
  if(!invalid)return true;
  $("paletteStatus").textContent="Проверьте цвета. Схема не сохранена.";
  $("paletteGroup").open=true;
  $("hex-"+invalid).focus();
  return false;
}
export function saveIfChanged(){
  if(JSON.stringify(saved)!==JSON.stringify(draft))$("savePalette").click();
}
export function officialTile(el,kind){
  tile(el,kind,kind==="holiday"?["holiday"]:[]);
}
export function setupPalette(){
  $("accentOwn").onchange=$("accentHex").oninput=()=>{
    const own=$("accentOwn").checked;
    $("accentMode").disabled=own;
    $("accentHex").hidden=!own;
    const value=$("accentHex").value;
    $("accentHex").setCustomValidity(!own||valid(value)?"":"Нужен цвет #123ABC");
    displayAccent(own?value:null);
  };
  restoreAccent();
  paint(document.documentElement,saved);
  const select=$("paletteSelect");
  for(const name of Object.keys(presets))select.add(new Option(name,name));
  select.add(new Option("Своя схема","custom"));
  select.onchange=()=>{
    if(select.value==="custom"&&saved.scheme!=="custom")draft.custom={...chosen(draft)};
    draft.scheme=select.value;
    preview();
  };
  for(const k of keys){
    const row=document.createElement("div"), swatch=document.createElement("input"), field=document.createElement("input");
    swatch.id="color-"+k;swatch.type="color";swatch.setAttribute("aria-label",labels[k]);
    field.id="hex-"+k;field.type="text";field.maxLength=7;field.setAttribute("aria-label",labels[k]+" HEX");
    swatch.oninput=()=>{field.value=swatch.value;field.oninput()};
    field.oninput=()=>{
      field.setAttribute("aria-invalid",String(!valid(field.value)));
      if(valid(field.value)){
        swatch.value=draft.custom[k]=field.value;
        paint($("palettePreview"),draft);
      }
      $("paletteStatus").textContent=valid(field.value)?"":"Нужен цвет в формате #123ABC";
    };
    const label=document.createElement("label");
    label.htmlFor=field.id;label.textContent=labels[k];
    row.append(label,swatch,field);
    $("paletteFields").append(row);
  }
  const demo=["work","work","training","travel","work","off","work","vacation","sick","transfer","other","holiday","rest","rest"];
  demo.forEach((k,i)=>{
    const el=document.createElement("i");el.textContent=i+1;
    tile(el,k,i===6?["holiday","edit","note","alert"]:k==="holiday"?["holiday"]:[]);
    el.title=labels[k];if(codes[k])el.dataset.badge=codes[k];
    $("palettePreview").append(el);
  });
  openPalette();
  $("resetPalette").onclick=()=>{
    draft={version:1,scheme:first,custom:colors(first)};
    select.value=first;preview();
  };
  $("savePalette").onclick=()=>{
    if(!paletteValid())return;
    try {localStorage.setItem(key,JSON.stringify(draft))}
    catch {$("paletteStatus").textContent="Не удалось сохранить схему.";return}
    saved=read();paint(document.documentElement,saved);
    $("paletteStatus").textContent="Цвета сохранены на этом устройстве.";
  };
}
