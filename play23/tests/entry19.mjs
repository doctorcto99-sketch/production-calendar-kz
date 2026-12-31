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
if(process.argv[3]){
 const mode=process.argv[3];
 historyData.accounts=[{begin:"2027-01-01",end:mode.startsWith("multi")?"2027-02-28":"2027-01-31",norm:mode.startsWith("multi")?320:160,confirmed:true,acceptPaid:true}];
 if(mode==="manual"){
  historyData.pays[0].value.hoursMode="manual";historyData.manualByMonth["2027-01"]=168;historyData.worked={};
 }
 if(mode==="off")historyData.pays[0].value.holidayEnabled=false;
 if(mode.startsWith("multi")){
  historyData.worked["2027-01-05"]+=8;
  let remaining=mode==="multiPlus"?160:152;
  for(let day=1;day<=28;day++){
   const t=Date.UTC(2027,1,day);
   if(cal.classify(t,"std",{}).kind==="work"){
    const hrs=Math.min(8,remaining);remaining-=hrs;historyData.worked[cal.iso(t)]=hrs;
   }
  }
 }
}
const raw=JSON.stringify(historyData);
localStorage.setItem(historyKey,raw);
const NativeDate=Date;
globalThis.Date=class extends NativeDate{constructor(...args){super(...(args.length?args:["2027-03-02T12:00Z"]))}static now(){return new NativeDate("2027-03-02T12:00Z").valueOf()}};
for(const s of document.querySelectorAll("script[src]"))await import(pathToFileURL(root+"/"+s.getAttribute('src')));
set('yearSelect',2027);set('monthJump',0);
const txt=id=>$(id).textContent.replace(/\s/g,"");
console.log("month",txt("payMonth"),"pay",txt("payOutput").slice(0,225),"period",txt("periodBody"));
assert.equal(localStorage.getItem(historyKey),raw);
if(process.argv[3]){
 const mode=process.argv[3];
 if(mode==="off"){assert.match(txt("payOutput"),/Ст.109/);assert.doesNotMatch(txt("payOutput"),/Начислено/);assert.match(txt("periodBody"),/исключено8ч/)}
 if(mode==="manual"){assert.match(txt("payOutput"),/Месячногоитоганедостаточно/);assert.match(txt("periodBody"),/Сверхурочныенеопределены/)}
 if(mode.startsWith("multi")){
   assert.match(txt("periodBody"),/Предварительно/);assert.doesNotMatch(txt("payOutput"),/Доплатапризакрытии/);
   set("monthJump",1);
   console.log(mode,txt("payOutput").slice(0,300));
   assert.match(txt("periodBody"),mode==="multiPlus"?/Сверхурочные8ч/:/Сверхурочные0ч/);
   assert.match(txt("payOutput"),mode==="multiPlus"?/Начислено328000/:/Начислено304000/);
 }
 assert.equal(localStorage.getItem(historyKey),raw);assert.deepEqual(errors,[]);
 console.log("PASS",mode);w.close();
}else{
assert.match(txt("payOutput"),/Начислено352000/);
assert.match(txt("payOutput"),/8000.*8000/);
assert.deepEqual(errors,[]);
if(!$("accountMode")){console.log("legacy reproduced");w.close()}
else{
 click('openSettings');$("payGroup").open=$("periodSettings").open=true;click("accountMode");
 set("accountNorm",160);click("accountPaid");click("accountConfirm");click("doneSettings");
 console.log("new",txt("payOutput").slice(0,300),txt("periodBody"),txt("historyError"));
 assert.match(txt("payOutput"),/Начислено344000/);
 for(const id of ['payOutput','periodBody']){
  assert.match(txt(id),/Сверхурочные0ч/);assert.match(txt(id),/исключено8ч/);assert.match(txt(id),/врасчёте160ч/);
 }
 const after=JSON.parse(localStorage.getItem(historyKey));
 for(const k of Object.keys(historyData))if(k!=="revision")assert.deepEqual(after[k],historyData[k]);
 const decode=x=>cal.decode(JSON.stringify({format:"calendar-kz-local-v2",history:x}));
 assert.deepEqual(decode(after),after);
 $('grid').querySelectorAll('button')[4].click();$("editBlock").open=true;$("labourBlock").open=true;
 set("labour",6);click("saveDay");
 const changed=JSON.parse(localStorage.getItem(historyKey));
 assert.equal(changed.days["2027-01-05"].labour,6);
 assert.equal(changed.days["2027-01-05"].note,"Сверка");
 assert.equal(changed.worked["2027-01-05"],9);
 assert.match(txt("periodBody"),/Потабелю165ч/);
 assert.match(txt("payOutput"),/требуютсверки/);assert.doesNotMatch(txt("payOutput"),/Начислено/);
 assert.deepEqual(decode(changed),changed);
 click("openSettings");$("payGroup").open=$("periodSettings").open=true;
 assert.equal($("accountMode").checked,true);
 assert.equal($("accountNorm").value,"160");
 set("accountEnd","2028-01-01");click("doneSettings");
 assert.equal(localStorage.getItem(historyKey),JSON.stringify(changed));
 assert.match(txt("historyError"),/одногогода/);
 click('cancelSettings');assert.deepEqual(errors,[]);
 console.log("PASS account settings, immutable history, fact split, note, backup, validation");w.close();
}

}
