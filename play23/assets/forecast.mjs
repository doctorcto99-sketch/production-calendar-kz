import releases from "./bulletins.mjs";
const DAY=86400000, key=t=>new Date(t).toISOString().slice(0,10);
const fixed={
 "01-01":"Новый год","01-02":"Новый год","03-08":"Международный женский день",
 "03-15":"День Конституции","03-21":"Наурыз мейрамы","03-22":"Наурыз мейрамы",
 "03-23":"Наурыз мейрамы","05-01":"Праздник единства народа Казахстана",
 "05-07":"День защитника Отечества","05-09":"День Победы","07-06":"День Столицы",
 "10-25":"День Республики","12-16":"День Независимости"
};
const modes=["std","six"];
const requireValid=ok=>{if(!ok)throw Error("Некорректная редакция календаря")};
function validDate(s){
 return /^20(2[5-9]|[3-9]\d)-\d\d-\d\d$|^2100-\d\d-\d\d$/.test(s)&&Number.isFinite(Date.parse(s))&&key(Date.parse(s))===s;
}
function buildYear(y,mode,records) {
 const days=new Map(), six=mode==="six";
 for(let t=Date.UTC(y,0,1);t<Date.UTC(y+1,0,1);t+=DAY){
  const date=key(t),d=new Date(t).getUTCDay(),weekend=d===0||(!six&&d===6);
  const event=fixed[date.slice(5)],church=date.endsWith("-01-07");
  days.set(date,{date,weekend,kind:event||church?"holiday":weekend?"off":"work",
   statutory:!!event,event:event||(church?"Православное Рождество":weekend?"Выходной":"Рабочий день"),
   label:event?"Праздник":church?"Особый выходной":weekend?"Выходной":"Рабочий"});
 }
 const current=records.filter(r=>+r.date.slice(0,4)===y&&(r.mode===mode||r.mode==="both"));
 for(const r of current.filter(r=>r.type==="religious")){
  const item=days.get(r.date);
  requireValid(item.kind!=="holiday");
  Object.assign(item,{kind:"holiday",event:"Первый день Курбан-айта",label:"Особый выходной"});
 }
 // Art. 5: find the next unoccupied working day for each collision.
 for(const day of days.values())if(day.statutory&&day.weekend){
  let t=Date.parse(day.date),next;
  do{t+=DAY;next=days.get(key(t));requireValid(next)}while(next.kind!=="work");
  Object.assign(next,{kind:"transfer",label:"Перенос",event:"Перенос с "+day.date,from:day.date});
 }
 for(const r of current.filter(r=>r.type==="swap")){
  const from=days.get(r.date),to=days.get(r.to);
  requireValid(from.kind==="off"&&to.kind==="work"&&!to.swapped);
  Object.assign(from,{kind:"work",label:"Рабочий (перенос)",event:"Рабочий вместо "+r.to,swapped:true});
  Object.assign(to,{kind:"transfer",label:"Перенос",event:"Перенос с "+r.date,from:r.date});
 }
 for(const d of days.values())Object.freeze(d);
 return days;
}
function summarize(days,month,mode){
 const result={estimated:true,calendar:0,days:0,h40:0,h36:0};
 for(const d of days.values())if(d.date.startsWith(month)){
  result.calendar++;
  if(d.kind==="work"){
   result.days++;
   result.h40+=mode==="std"?8:new Date(d.date).getUTCDay()===6?5:7;
  }
 }
 result.h36=result.days*(mode==="std"?72:60)/10;
 return Object.freeze(result);
}
export function createEdition(previous,release){
 const {revision,records}=release;
 requireValid(Number.isInteger(revision)&&revision===(previous?.revision||0)+1&&Array.isArray(records)&&records.length<=500);
 const ids=new Set(),years=new Set(),cache=new Map(),monthly=new Map(),changed=new Set();
 for(const r of records){
  requireValid(r.revision===revision&&validDate(r.date)&&typeof r.basis==="string"&&r.basis.trim().length>0&&
   /^https:\/\/(www\.gov\.kz|adilet\.zan\.kz|old\.adilet\.zan\.kz)\//.test(r.source)&&
   (modes.includes(r.mode)||r.mode==="both")&&
   (r.type==="swap"?validDate(r.to)&&r.to.slice(0,4)===r.date.slice(0,4):r.type==="religious"&&r.mode==="both"&&!r.to));
  for(const mode of modes.filter(m=>r.mode===m||r.mode==="both")){
   for(const date of [r.date,r.to].filter(Boolean)){
    const id=mode+date;requireValid(!ids.has(id));ids.add(id);
   }
   if(r.type==="religious"){
    const id="religion"+mode+r.date.slice(0,4);requireValid(!ids.has(id));ids.add(id);
   }
  }
 }
 const data=records.map(r=>Object.freeze({...r}));
 const old=previous?.records||[];
 // Historical tables remain pinned to the Ministry XLS. Revisions carry a full snapshot.
 if(previous)requireValid(JSON.stringify(old.filter(r=>r.date<"2028").map(strip))===JSON.stringify(data.filter(r=>r.date<"2028").map(strip)));
 function strip({revision,...r}){return r}
 for(const r of [...data,...old])if(r.date>="2028")years.add(+r.date.slice(0,4));
 function get(y,m){
  const k=y+m;
  if(!cache.has(k))cache.set(k,buildYear(y,m,data));
  return cache.get(k);
 }
 function day(date,mode){
  const y=+date.slice(0,4);
  return y>=2028&&y<=2100?get(y,mode==="six"?"six":"std").get(date):undefined;
 }
 for(const y of years)for(const mode of modes){
  for(const [date,row] of get(y,mode)){
   const before=previous?.day(date,mode);
   if(!before||row.kind!==before.kind||row.event!==before.event)changed.add(date.slice(0,7)+mode);
  }
 }
 function norm(month,mode){
  requireValid(modes.includes(mode)&&validDate(month+"-01")&&month>="2028");
  const k=month+mode;
  if(previous&&!changed.has(k))return previous.norm(month,mode);
  if(!monthly.has(k))monthly.set(k,summarize(get(+month.slice(0,4),mode),month,mode));
  return monthly.get(k);
 }
 for(const k of changed)norm(k.slice(0,7),k.slice(7));
 return Object.freeze({revision,records:Object.freeze(data),changed:Object.freeze([...changed]),day,norm});
}
export function activate(ledger,storage){
 const id="calendar-kz-edition-v1",versions=[];
 let error=false,current;
 for(const r of ledger)try{current=createEdition(current,r);versions.push(current)}catch{error=true;break}
 requireValid(current);
 let previous,cached;
 try{
  const raw=storage?.getItem(id),saved=raw?JSON.parse(raw):{},n=saved.active;
  if(raw!=null)requireValid(Number.isInteger(n)&&n>=1&&n<=current.revision);
  cached=n;
  if(raw!=null)requireValid(Number.isInteger(saved.from)&&saved.from>=1&&saved.from<=n);
  previous=versions[(n===current.revision?saved.from:n)-1];
  if(error&&cached)current=versions[cached-1];
  if(!error&&storage&&n!==current.revision){
   storage.setItem(id,JSON.stringify({active:current.revision,from:previous?.revision||current.revision}));
  }
 }catch{error=true;current=versions.find(v=>v.revision===cached)||current}
 return {current,previous,error,versions};
}
let storage;
try{storage=globalThis.localStorage}catch{}
export const state=activate(releases,storage);
let active=state.current;
export function usingEdition(edition,fn){
 const original=active;
 try{active=edition;return fn()}finally{active=original}
}
export function projection(date,mode){return active.day(date,mode)}
export function normFor(y,m,mode,week){
 const r=active.norm(y+"-"+String(m+1).padStart(2,"0"),mode);
 return {...r,hours:week===36?r.h36:r.h40};
}
export function warning(y){
 const known=active.records.some(r=>r.type==="religious"&&r.date.startsWith(y+"-"));
 return "Прогноз · "+y+" · не утверждён. "+(known?"":"Курбан-айт пока не учтён. ")+"Возможны дополнительные переносы.";
}
