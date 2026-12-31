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
if(process.argv[3]){
 localStorage.setItem(historyKey,fs.readFileSync(process.argv[3],"utf8"));
 localStorage.setItem("calendar-kz-edition-v1",'{"active":1,"from":1}');
}
for(const s of document.querySelectorAll("script[src]"))await import(pathToFileURL(root+"/"+s.getAttribute('src')));
if(!$("guide").hidden)click("skipGuide");
const initial=localStorage.getItem(historyKey);
click("official");
const norms=JSON.parse(fs.readFileSync("tests/ministry18.json"));
for(const year of [2025,2026,2027,2028,2029,2030,2031,2032,2033,2034,2035,2100]){
 set("normYear",year);
 for(const mode of ["std","six"]){
  set("normMode",mode);
  assert.equal($("normRows").rows.length,12);
  assert.equal($("normSummary").textContent.includes("Прогноз"),year>2027);
  if(norms[year]){
   for(let i=0;i<12;i++){
    const vals=[...$("normRows").rows[i].cells].slice(1).map(c=>Number(c.textContent.replace(/\s/g,"").replace(",",".")));
    const row=norms[year].rows[i];assert.deepEqual(vals,(mode==="std"?[2,3,7]:[4,5,9]).map(k=>+row[k].toFixed(1)));
   }
  }
  if(year===2028){assert.match($("normWarning").textContent,/Курбан-айт/); console.log(mode,$("normSummary").textContent,$("normWarning").textContent,$("normFoot").textContent)}
 }
}
set("normYear",2028);set("normMode","std");
$("normRows").rows[0].querySelector("button").click();
assert.match($("publicDays").textContent,/Перенос с 2028-01-01/);
$("publicDays").querySelector("button").click();
assert.match($("estimate").textContent,/Прогноз/);
assert.match($("hoursRow").textContent,/144/);
assert.equal(localStorage.getItem(historyKey),initial);
if(!process.argv[3]){
 click('openSettings');$("payGroup").open=true;
 $("payRate").value="1500";$("payRate").dispatchEvent(new Event("input"));$("confirmHistory").checked=true;click("doneSettings");
 console.log("pay",$("payMonth").textContent,$("payOutput").textContent.slice(0,198));
 assert.match($("payOutput").textContent.replace(/\s/g,""),/216000/);
 $("grid").querySelectorAll("button")[4].click();
 $("actual").value="6";$("memo").value="Синтетическая отметка";click("saveDay");
 assert.match($("payOutput").textContent.replace(/\s/g,""),/213000/);
 fs.writeFileSync(process.argv[4]||"../synthetic.json",localStorage.getItem(historyKey));
}else{
 set("monthJump",1);
 console.log("revision",$("payOutput").textContent.slice(0,255));
 assert.match($("payOutput").textContent,/После уточнения/);
 assert.equal(localStorage.getItem(historyKey),initial);
}
assert.deepEqual(errors,[]);console.log('Entry PASS');w.close()
