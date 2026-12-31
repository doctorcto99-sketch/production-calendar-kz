import assert from "node:assert/strict";
import test from "node:test";
import {paidPlan,payWindow,scheduledDailyHours,attendance,iso,premiumCalc,actualHours,overtime,payEstimate,officialNorm,classify} from "../assets/calendar.mjs";
const c={mode:"shift",anchor:"2027-01-01",phase:"work",on:22,off:22,hours:12,pause:30};
const t=Date.UTC(2027,0,7);
test("Paid plan and replacement fact are independent of shift cycle",()=>{
  assert.equal(paidPlan(12,0),12);
  for(const m of [-1,720,721,0.5,1440,NaN])assert.throws(()=>paidPlan(12,m));
  assert.equal(paidPlan(12,719),1/60);
  assert.equal(attendance(t,"shift",c),12);
  assert.equal(scheduledDailyHours(t,"shift",c),11.5);
  const local={...c,days:{"2027-01-07":{status:"auto",plan:null,pause:60}}};
  assert.equal(scheduledDailyHours(t,"shift",local),11);
  assert.equal(scheduledDailyHours(t+86400000,"shift",local),11.5);
  const p={holidayEnabled:true,multiplier:1.5,worked:{"2027-01-07":8}};
  const adj=premiumCalc(t,t,"shift",local,p,1500);
  assert.equal(actualHours(11,adj.adjust),8);
  assert.deepEqual([adj.hours,adj.extra],[8,6000]);
  p.worked["2027-01-07"]=0;
  assert.equal(premiumCalc(t,t,"shift",local,p,1500).extra,0);
  assert.equal(payEstimate({rate:100.5,kind:"hour",hours:paidPlan(12,1)}).base,1204.33);
});
test("14th, leap February, clamping and anchor change share exactly one boundary",()=>{
 const dates=(y,m,d,n)=>payWindow(y,m,d,n).map(iso);
 assert.deepEqual(dates(2027,0,14),["2027-01-14","2027-02-14"]);
 assert.deepEqual(dates(2027,0,31),["2027-01-31","2027-02-28"]);
 assert.deepEqual(dates(2028,1,31),["2028-02-29","2028-03-31"]);
 assert.deepEqual(dates(2028,11,29),["2028-12-29","2029-01-29"]);
 for(const d of [0,32,1.5])assert.throws(()=>payWindow(2028,0,d));
 for(let i=1;i<=31;i++)for(let m=0;m<12;m++){
   const w=payWindow(2028,m,i,32-i),next=payWindow(2028,m+1,32-i);
   assert.equal(w[1],next[0]);assert.ok(w[0]<w[1]);
 }
});
test("No implicit overtime charge or invented future norm",()=>{
 assert.deepEqual(overtime(168,160,50,1500),{hours:8,extra:6000});
 assert.deepEqual(overtime(168,160),{hours:8,extra:0});
 assert.deepEqual(overtime(168,null,50,1500),{hours:null,extra:0});
 assert.deepEqual(overtime(0,160,50,1500),{hours:0,extra:0});
 assert.equal(officialNorm(1,"std",40,2028),null);
 assert.equal(classify(Date.UTC(2028,1,29),"std",{forecast:true}).estimated,true);
});
