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
historyData.accounts=[{begin:"2027-01-01",end:"2027-01-31",norm:mode==="zero"?160:152,confirmed:true,acceptPaid:true}];
pay.period.percent=Number.isFinite(+mode)?+mode:mode==="zero"||mode==="rest"?0:50;
if(mode==="salary"){pay.kind="salary";pay.period.percent=0;pay.salaryRateMode="norm"}
if(mode==="off")pay.holidayEnabled=false;
if(mode==="holidayRest")pay.compensation="rest";
if(mode==="manual"){pay.hoursMode="manual";historyData.manualByMonth["2027-01"]=168}
if(mode==="missing")pay.rate=null;
if(mode==="split")historyData.days["2027-01-05"].labour=6;
if(mode==="annual")pay.annual=true;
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
for(const id of ["periodBody","payOutput"]){
 assert.ok(txt(id).includes("Сверхурочные"+(mode==="zero"?0:mode==="split"?5:8)+"ч"));
 assert.match(txt(id),/исключено8ч/);
}
if(["50","75","zero"].includes(mode)){
 const expected=mode==="50"?352000:mode==="75"?356000:344000;
 assert.ok(output.includes("Начислено"+expected+"₸"));assert.ok(output.includes("Наруки"+expected+"₸"));
}else{
 assert.doesNotMatch(output,/Начислено|Наруки|Удержания|Доплатапризакрытии|₸/);
 assert.match(output,/итогнеопределён/);
 if(mode!=="salary"&&pay.period.percent<50)assert.match(output,/ниже50%/);
 if(["holidayRest","off"].includes(mode))assert.match(output,/Ст.109/);
 if(["manual","split"].includes(mode))assert.match(output,/сверки/);
 if(["missing","salary"].includes(mode))assert.match(output,/Окладили/);
}
if(mode==="rest"){
 click("openSettings");$("payGroup").open=$("periodSettings").open=true;
 assert.equal($("accountOtRest").checked,false);
 click("accountOtRest");click("doneSettings");
 assert.match(txt("payOutput"),/минимум480мин/);assert.doesNotMatch(txt("payOutput"),/₸|Наруки/);
 const saved=JSON.parse(localStorage.getItem(historyKey));
 assert.equal(saved.accounts[0].otRest,true);assert.deepEqual(saved.pays,historyData.pays);
 assert.deepEqual(cal.decode(JSON.stringify({format:"calendar-kz-local-v2",history:saved})),saved);
 click("openSettings");assert.equal($("accountOtRest").checked,true);click("cancelSettings");
}
assert.deepEqual(errors,[]);console.log("PASS",mode);w.close();
