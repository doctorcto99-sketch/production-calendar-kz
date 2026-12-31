// npm install --no-save --ignore-scripts jsdom@26.1.0
import {JSDOM} from "jsdom";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import {pathToFileURL} from "node:url";
const root=path.resolve(process.argv[2]||"assets");
const dom=new JSDOM(fs.readFileSync(root+"/index.html","utf8"),{url:"https://appassets.androidplatform.net/index.html",pretendToBeVisual:true});
const w=dom.window;
globalThis.setInterval=w.setInterval.bind(w);
for(const k of ["window","document","localStorage","Option","Event","CustomEvent","HTMLElement","HTMLButtonElement","HTMLInputElement","Element","Node","getComputedStyle","requestAnimationFrame","cancelAnimationFrame","location","sessionStorage"])globalThis[k]=w[k];
w.matchMedia=globalThis.matchMedia=()=>({matches:false,addEventListener(){}});
w.scrollTo=w.HTMLElement.prototype.scrollIntoView=()=>{};
w.HTMLDialogElement.prototype.showModal=function(){this.open=true};
w.HTMLDialogElement.prototype.close=function(){this.open=false;this.dispatchEvent(new Event("close"))};
globalThis.addEventListener=w.addEventListener.bind(w);
const errors=[];w.addEventListener("error",e=>errors.push(e.message));
const $=id=>document.getElementById(id),click=id=>$(id).click();
function set(id,value){$(id).value=value;$(id).dispatchEvent(new Event("change"))}
const historyKey='calendar-kz-history-v2';
const historyData={schema:2,start:"2027-01",schedules:[{effective:"2027-01",value:{mode:"std",anchor:"2027-01-01",on:2,off:2,phase:"work",week:40,hours:12,travelOut:0,travelBack:0}}],pays:[{effective:"2027-01",value:{kind:"hour",rate:2000,hoursMode:"schedule",basis:"std40",prorate:false,annual:false,holidayEnabled:true,restEnabled:false,weekendEnabled:false,multiplier:1.5,compensation:"pay",salaryRateMode:"manual",premiumRate:null,indexEnabled:false,indexPercent:0,indexBase:"2027-01",period:{anchor:1,limit:160,percent:50},addons:[],deductions:[]}}],worked:{"2027-01-01":8},travelManual:{},manualByMonth:{},holidayManual:{},showAd:false,theme:"system",accent:"teal",revision:3,view:1,days:{"2027-01-05":{status:"auto",plan:null,note:"Сверка",reminder:null}}};
const cal=await import(pathToFileURL(root+"/calendar.mjs"));
let i=0;
for(let d=1;d<=31;d++){
 const t=Date.UTC(2027,0,d);
 if(cal.classify(t,"std",{}).kind==="work")historyData.worked[cal.iso(t)]=i++<16?9:8;
}

const mode=process.argv[3],pay=historyData.pays[0].value;

const key="2027-01-05";
historyData.worked[key]=10;
historyData.worked["2027-01-06"]-=1;
assert.equal(Object.values(historyData.worked).reduce((a,b)=>a+b),168);
pay.holidayEnabled=false;
const row={begin:key,end:key,norm:0,confirmed:true,acceptPaid:true};
historyData.accounts=[row];
if(mode==="adjacent"){
 pay.holidayEnabled=true;
 historyData.accounts=[{...row,begin:"2027-01-01",norm:0},{...row,begin:"2027-01-06",end:"2027-01-31",norm:150}];
}
if(mode==="only"||mode==="blank"){
 for(const k of Object.keys(historyData.worked))historyData.worked[k]=k===key?10:0;
 if(mode==="blank")delete historyData.worked[key];
}
if(mode==="plan"){delete historyData.accounts;pay.period.anchor=14;}
const raw=JSON.stringify(historyData);
localStorage.setItem(historyKey,raw);
const NativeDate=Date;
globalThis.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:["2027-03-02T12:00Z"]))}static now(){return new NativeDate("2027-03-02T12:00Z").valueOf()}};
for(const s of document.querySelectorAll("script[src]"))await import(pathToFileURL(root+"/"+s.getAttribute('src')));
set('yearSelect',2027);set('monthJump',0);
const txt=id=>$(id).textContent.replace(/\s/g,"");

const output=txt("payOutput");
console.log(mode,output.slice(0,340));
assert.equal(localStorage.getItem(historyKey),raw);

console.log("period",txt("periodBody"));
assert.equal(localStorage.getItem(historyKey),raw);
if(mode==="before")assert.match(output,/Начислено346000/);
else if(mode==="plan"){
 assert.match(output,/Начислено344000/);assert.match(output,/Обычныйплан/);
 assert.match(txt("periodTitle"),/14.01.2027.*13.02.2027/);
}else{
 assert.doesNotMatch(output,/Начислено|Наруки|Удержания|₸/);
 for(const id of ["periodBody","payOutput"]){
  assert.match(txt(id),mode==="adjacent"?/Несколькоучётных/:/Часытолькозавыбранный/);
  assert.match(txt(id),mode==="blank"?/Сверхурочныенеопределены/:/Сверхурочные10ч/);
  if(mode==="adjacent")assert.match(txt(id),/Сверхурочные0ч/);
 }
}
assert.deepEqual(errors,[]);console.log("PASS",mode);w.close();
