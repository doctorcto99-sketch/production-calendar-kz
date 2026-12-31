import test from "node:test";
import assert from "node:assert/strict";
import {monthOvertime,classify,iso} from "../assets/calendar.mjs";
const row={begin:"2027-01-05",end:"2027-01-05",norm:0,confirmed:true,acceptPaid:true};
const c={mode:"std",week:40};
const pay={kind:"hour",rate:2000,period:{percent:50},holidayEnabled:false,multiplier:1.5,compensation:"pay"};
const facts={"2027-01-01":8};
let left=160;
for(let i=1;i<=31;i++){
 const t=Date.UTC(2027,0,i);
 if(classify(t,c.mode,c).kind==="work"){const h=Math.min(left,10);facts[iso(t)]=h;left-=h}
}
const calc=(rows,paidFacts=facts,p=pay)=>monthOvertime({rows,month:"2027-01",today:"2027-03-01",scheduleFor:()=>c,payFor:()=>p,paidFacts,paid:168,limit:160,percent:50,rate:2000});
test("Jan5 cannot validate Jan1 holiday or remaining monthly pay",()=>{
 assert.equal(Object.values(facts).reduce((a,b)=>a+b),168);
 for(const r of [row,{...row,begin:"2027-01-01"},{...row,end:"2027-01-31"}]){
  const a=calc([r]);assert.equal(a.cashPending,true);assert.ok(a.scopeWarning);
 }
 const a=calc([row]);assert.equal(a.hours,10);assert.equal(a.parts[0].actual,10);
});
test("Partial dates with only one fact, no fact, or zero",()=>{
 for(const h of [10,null,0]){
  const a=calc([row],h===null?{}:{[row.begin]:h});
  assert.equal(a.hours,h);assert.equal(a.cashPending,true);assert.ok(a.scopeWarning);
 }
});
test("Adjacent periods hold month without duplicate money",()=>{
 const a=calc([{...row,begin:"2027-01-01"},{...row,begin:"2027-01-06",end:"2027-01-31",norm:145}],facts,{...pay,holidayEnabled:true});
 assert.deepEqual(a.parts.map(p=>p.hours),[10,5]);assert.equal(a.extra,0);assert.equal(a.cashPending,true);
});
test("Ordinary estimate and full calendar month retained",()=>{
 assert.equal(calc([]).extra,8000);
 const a=calc([{...row,begin:"2027-01-01",end:"2027-01-31",norm:152}],facts,{...pay,holidayEnabled:true});
 assert.equal(a.extra,8000);assert.equal(a.cashPending,false);assert.equal(a.scopeWarning,undefined);
});
