import test from "node:test";
import assert from "node:assert/strict";
import {periodResult,checkAccounts,monthOvertime,classify,iso} from "../assets/calendar.mjs";
const row={begin:"2027-01-01",end:"2027-01-31",confirmed:true,acceptPaid:true,norm:152};
const c={mode:"std",week:40},pay={kind:"hour",rate:2000,period:{percent:50},holidayEnabled:true,multiplier:1.5,compensation:"pay"};
const facts={"2027-01-01":8};
let left=160;
for(let i=1;i<=31;i++){
 const t=Date.UTC(2027,0,i);
 if(classify(t,c.mode,c).kind==="work"){const h=Math.min(left,10);facts[iso(t)]=h;left-=h}
}
const calc=(p={},r={},days={},f=facts)=>periodResult({...row,...r},"2027-01","2027-03-01",()=>({...c,days}),()=>({...pay,...p}),f);
for(const [percent,amount] of [[0,null],[10,null],[49.99,null],[50,8000],[75,12000]]){
 test("108 hourly "+percent+"%",()=>{
  const p={period:{percent}},a=calc(p);
  assert.deepEqual([a.actual,a.excluded,a.qualifying,a.hours,a.cashDue,a.extra,a.cashPending],[168,8,160,8,amount,amount??0,amount===null]);
  if(amount===null)assert.match(a.status,/ниже 50/);
  assert.equal(calc(p,{norm:160}).cashDue,0);
  const normal=monthOvertime({month:"2027-01",paid:168,limit:160,percent,rate:2000});
  assert.equal(normal.summed,false);assert.equal(normal.extra,Math.round(16000*percent)/100);
 });
}
test("Agreed overtime rest is separate from holiday compensation",()=>{
 const a=calc({period:{percent:0}},{otRest:true,norm:152.5});
 assert.equal(a.restHours,7.5);assert.equal(a.cashDue,null);assert.equal(a.extra,0);
 assert.throws(()=>checkAccounts([{...row,otRest:1}]));
 const h=calc({compensation:"rest",period:{percent:10}});
 assert.equal(h.restHours,null);assert.match(h.status,/108.*109/);
});
test("109 separate holiday and personal rest coverage",()=>{
 for(const p of [{multiplier:1.4999},{holidayEnabled:false},{compensation:"rest"}]){
  const a=calc(p);assert.equal(a.cashDue,null);assert.equal(a.hours,8);assert.match(a.status,/109/);
 }
 for(const restEnabled of [true,false]){
  const a=calc({restEnabled},{},{},{...facts,"2027-01-09":5});
  assert.equal(a.excluded,13);assert.equal(a.hours,8);assert.equal(a.cashPending,!restEnabled);
 }
});
test("Unknown basis, salary, manual, separate fact and schedule-only gaps",()=>{
 for(const p of [{rate:0},{rate:null},{kind:"salary"},{hoursMode:"manual"}]){
  const a=calc(p);assert.equal(a.hours,8);assert.equal(a.cashDue,null);
 }
 for(const f of [facts,{...facts,"2027-01-05":undefined}]){
  const a=calc({},{},{"2027-01-05":{status:"auto",labour:8}},f);
  assert.equal(a.hours,6);assert.equal(a.cashDue,null);assert.match(a.status,/сверки/);
 }
});
