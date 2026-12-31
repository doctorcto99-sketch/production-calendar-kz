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

for(const s of document.querySelectorAll("script[src]"))await import(pathToFileURL(root+"/"+s.getAttribute("src")));
click("openSettings");
$("about").querySelector("summary").click();
assert.ok($("about").open);
const url="https://github.com/doctorcto99-sketch/production-calendar-kz/blob/main/PRIVACY-RU-EN.md";
const matches=[...document.querySelectorAll("#about a")].filter(a=>a.href===url);
assert.equal(matches.length,1);
const link=matches[0];
assert.equal(link.textContent,"Политика конфиденциальности");
assert.equal(link.target,"");
assert.match($("privacy").textContent,/системного переноса/);
assert.match($("about").textContent,/1\.3\.5 · сборка 23/);
let count=0;
document.addEventListener("click",e=>{if(e.target===link){assert.ok(!e.defaultPrevented);assert.equal(e.target.href,url);e.preventDefault();count++}});
link.click();assert.equal(count,1);assert.deepEqual(errors,[]);
console.log("PASS jsdom Settings > About > exact public policy click, browser navigation intercepted in test");
w.close();
