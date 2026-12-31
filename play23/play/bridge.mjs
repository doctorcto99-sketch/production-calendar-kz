import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {resolve} from "node:path";
import vm from "node:vm";
const base=resolve(process.argv[2],"assets");
const {initFx}=await import(base+"/fx.mjs");
const calls=[],fields={},$=id=>fields[id]??={add(){}};
globalThis.window={NativeCalendar:{loadRates(...args){calls.push(args);return false}}};
globalThis.Option=class {};
globalThis.localStorage={getItem(){return null},setItem(){}};
initFx($,()=>"2026-12-31",()=>{});
$("currency").value="USD";$("currency").onchange();$("fxApply").onclick();
assert.equal(calls.length,0);
$("fxRefresh").onclick();
$("fxMode").value="past";$("fxDate").value="2025-12-30";$("fxRefresh").onclick();
$("fxMode").value="manual";$("fxManual").value="500";$("fxApply").onclick();
assert.deepEqual(calls,[[""],["2025-12-30"]]);
const code=readFileSync(base+"/app.mjs","utf8");
const start=code.indexOf('  {\n    const link = document.createElement("a");\n    link.href = "https://github.com/');
assert(start>0);
const links=[];
vm.runInNewContext(code.slice(start,code.indexOf('  $("rawCopy").hidden',start)),{
 document:{createElement(){return {}}},element(){},$:()=>({replaceChildren(a){links.push(a.href)},append(a){links.push(a.href)}})
});
const addr="https://github.com/doctorcto99-sketch/production-calendar-kz";
assert.deepEqual(links,[addr,addr+"/issues"]);
console.log("Node UI stubs PASS. No calls on startup/currency/manual. Native bridge receives empty string or date only. Exact external links without form text.");
