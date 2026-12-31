import test from "node:test";
import assert from "node:assert/strict";
import {classify,shiftValid,shiftStatus,iso,scheduledDailyHours,monthBounds,premiumCalc,payEstimate,actualHours} from "../assets/calendar.mjs";
const day=86400000,base=Date.UTC(2027,11,1);
for(const [on,off] of [[60,30],[90,30],[45,15],[30,90],[180,180]])
 for(const phase of ["work","off"])test(on+"/"+off+" "+phase+" across 2027–29",()=>{
  const c={on,off,phase,mode:"shift",hours:12,pause:30,anchor:iso(base),travelOut:0,travelBack:0};
  assert.ok(shiftValid(c));
  const first=phase==="off"?off:0;
  const expected=k=>((k-first)%(on+off)+(on+off))%(on+off)<on;
  const exceptional=base+(first+6)*day;
  const edited={...c,days:{[iso(exceptional)]:{status:"off",plan:0}}};
  for(let i=-365;i<=760;i++){
   const t=base+i*day,work=expected(i);
   assert.equal(shiftStatus(t,c),work?"work":"off");
   assert.equal(classify(t,"shift",edited).kind,work&&t!==exceptional?"work":"off");
   assert.equal(scheduledDailyHours(t,"shift",c),work?11.5:0);
  }
  const [a,b]=monthBounds(2028,1);
  assert.equal(iso(b),"2028-02-29");
  let planned=0;
  for(let t=a;t<=b;t+=day)if(expected((t-base)/day))planned+=11.5;
  const adjustment=premiumCalc(a,b,"shift",c,{multiplier:1.5,worked:{"2028-02-29":8}},1500);
  const paid=actualHours(planned,adjustment.adjust);
  assert.equal(paid,planned+8-(expected(90)?11.5:0));
  assert.equal(payEstimate({kind:"hour",rate:1500,hours:paid}).base,paid*1500);
 });
test("Independent limits for each phase",()=>{
 const c={anchor:"2028-02-29",on:90,off:30};
 for(const k of ["on","off"]){
  for(const n of [0,-1,0.1,181,1e9,"30",null])assert.equal(shiftValid({...c,[k]:n}),false);
  for(const n of [1,60,90,180])assert.equal(shiftValid({...c,[k]:n}),true);
 }
});
