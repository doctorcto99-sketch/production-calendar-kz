import test from "node:test";
import assert from "node:assert/strict";
import {periodResult,checkAccounts,monthOvertime,iso,parseISO,monthBounds,classify,premiumCalc,scheduledDailyHours,isHoliday,ACCOUNT_FROM} from "../assets/calendar.mjs";
import {usingEdition,state,createEdition,normFor} from "../assets/forecast.mjs";
import bulletins from "../assets/bulletins.mjs";
const row={begin:"2027-01-01",end:"2027-01-31",norm:160,confirmed:true,acceptPaid:true};
const c={mode:"std",week:40,days:{}},p={rate:2000,kind:"hour",period:{percent:50},hoursMode:"schedule",multiplier:1.5};
const shift={...c,mode:"shift",on:22,off:22,anchor:row.begin,hours:12};
const single=(day,sch=c,options={})=>periodResult({...row,begin:day,end:day,norm:0,...options},day.slice(0,7),"2028-01-01",()=>sch,()=>p,{[day]:8});
function facts(month,total,sch=c){
 const [a,b]=monthBounds(2027,month);
 let facts={};
 for(let t=a;t<=b;t+=86400000)if(classify(t,sch.mode,sch).kind==="work"){
   const n=Math.min(10,total);facts[iso(t)]=n;total-=n;
 }
 assert.equal(total,0);return facts;
}
const jan={...facts(0,160),"2027-01-01":8};
const result=(paidFacts=jan,rows=[row],month="2027-01",today="2027-03-01",payFor=()=>p,scheduleFor=()=>c)=>monthOvertime({
 paidFacts,rows,month,today,scheduleFor,payFor,paid:168,limit:160,percent:50,rate:2000
});
test("Article 75(10): premium toggle, time off and holiday/rest union",()=>{
 for(const holidayEnabled of [true,false])for(const compensation of ["pay","rest"]){
  const pay={...p,worked:jan,holidayEnabled,compensation};
  const r=result(jan,[row],"2027-01","2027-02-01",()=>pay);
  const q=r.parts[0];
  assert.deepEqual([q.actual,q.excluded,q.qualifying,q.hours,r.extra],[168,8,160,0,0]);
  const adj=premiumCalc(...monthBounds(2027,0),"std",c,pay,p.rate);
  assert.equal(adj.extra,holidayEnabled&&compensation==="pay"?8000:0);
 }
 const overlap=single("2027-01-02",{...shift,anchor:"2026-12-01"});
 assert.equal(overlap.excluded,8);assert.equal(overlap.qualifying,0);
 assert.equal(result(jan,[]).extra,8000);
});
test("Personal cycle, not blanket weekends. Transfer vs holiday, 5 and 6 days",()=>{
 for(const k of ["2027-01-09","2027-01-10","2027-01-04"])assert.equal(single(k,shift).excluded,0);
 assert.equal(isHoliday("2027-01-04"),false);
 assert.equal(single("2027-01-04",c).excluded,8);
 assert.equal(single("2027-01-04",{...c,mode:"six"}).excluded,0);
 assert.equal(single("2027-01-09",{...c,mode:"six"}).excluded,0);
 assert.equal(single("2027-01-09",c).excluded,8);
 assert.equal(single("2027-01-25",shift).excluded,8);
 assert.equal(single("2027-01-25",{...shift,days:{"2027-01-25":{status:"work",plan:8}}}).excluded,8);
 assert.equal(single("2027-01-25",{...shift,days:{"2027-01-25":{status:"work",dayBasis:"work",plan:8}}}).excluded,0);
 assert.equal(single("2027-01-05",{...shift,days:{"2027-01-05":{status:"auto",dayBasis:"rest",plan:null}}}).excluded,8);
 assert.equal(single("2027-01-07",shift).excluded,8);
 assert.equal(single("2027-05-16",{...shift,anchor:"2027-05-15"}).excluded,8);
 assert.equal(single("2027-07-03").excluded,0);
 assert.equal(single("2027-07-05").excluded,8);
});
test("No invented daily actual, pay split, manual totals, leave, salary, zero, changes",()=>{
 assert.equal(result({},[row],"2027-01","2027-02-01",()=>({...p,hoursMode:"manual"})).hours,null);
 assert.equal(result(jan,[{...row,confirmed:false}]).hours,null);
 assert.equal(result(jan,[{...row,acceptPaid:false}]).hours,null);
 for(const status of ["vacation","sick","travel"]){
  const d=single("2027-01-05",{...c,days:{"2027-01-05":{status,plan:0}}});
  assert.equal(d.actual,0);
 }
 const d=single("2027-01-05",{...c,days:{"2027-01-05":{status:"training",plan:11,labour:6}}});
 assert.equal(d.actual,6);
 const more={...jan,"2027-01-29":8};
 const salary=result(more,[row],"2027-01","2027-02-01",()=>({...p,kind:"salary"}));
 assert.equal(salary.hours,8);assert.equal(salary.extra,0);
 assert.equal(result(more).extra,8000);
 const zero=result(facts(0,0));assert.equal(zero.hours,0);assert.equal(zero.extra,0);
});
test("Period sum once: 168+152 vs 320, no early close, explicit date, changed rate",()=>{
 const multi=[{...row,end:"2027-02-28",norm:320}];
 const f={...facts(0,168),...facts(1,152)};
 const first=result(f,multi);assert.equal(first.hours,null);assert.equal(first.extra,0);
 assert.equal(result(f,multi,"2027-02","2027-02-28").hours,null);
 assert.equal(result(f,multi,"2027-02").hours,0);
 const plus={...facts(0,168),...facts(1,160)};
 assert.equal(result(plus,multi).extra+result(plus,multi,"2027-02").extra,8000);
 assert.equal(result(plus,multi,"2027-02","2027-03-01",k=>k==="2027-02"?p:{...p,rate:1000}).extra,0);
 const cross={...row,begin:"2026-12-31",end:"2027-01-02",norm:7};
 const r=result({"2026-12-31":8,"2027-01-01":8},[cross]);
 assert.equal(r.hours,1);assert.equal(r.extra,1000);
});
test("Law boundary, unconfirmed future, malformed and overlapping periods, leap year",()=>{
 assert.equal(ACCOUNT_FROM,"2026-06-08");
 assert.equal(single("2026-06-07").hours,null);
 assert.equal(single("2026-06-08").hours,8);
 assert.equal(single("2026-06-07",c,{end:"2026-06-08"}).hours,null);
 assert.equal(single("2028-01-05").hours,null);
 checkAccounts([{...row,begin:"2028-01-01",end:"2028-12-31"}]);
 checkAccounts([{...row,begin:"2028-02-29",end:"2029-02-28"}]);
 for(const change of [{norm:-1},{norm:Infinity},{norm:800},{end:"2027-02-29"},{end:"2026-01-01"},{end:"2028-01-01"},{begin:"2028-02-29",end:"2029-03-01"},{garbage:true}])
   assert.throws(()=>checkAccounts([{...row,...change}]));
 assert.throws(()=>checkAccounts([row,row]));
});
test("Forecast March/Aug; synthetic May special day in both schedules",()=>{
 for(const [mode,march,aug] of [["std",144,184],["six",146,181]]){
  assert.equal(normFor(2028,2,mode,40).hours,march);
  assert.equal(normFor(2028,7,mode,40).hours,aug);
 }
 const snapshot=JSON.stringify(jan);
 const r={type:"religious",date:"2028-05-04",mode:"both",basis:"Synthetic only",revision:2,source:bulletins[0].records[0].source};
 const second=createEdition(state.current,{revision:2,records:[...bulletins[0].records.map(x=>({...x,revision:2})),r]});
 const totals=()=>["std","six"].flatMap(mode=>[40,36].map(w=>normFor(2028,4,mode,w).hours));
 assert.deepEqual(totals(),[160,144,160,144]);
 usingEdition(second,()=>assert.deepEqual(totals(),[152,136.8,153,138]));
 assert.deepEqual(second.changed,["2028-05std","2028-05six"]);
 assert.equal(snapshot,JSON.stringify(jan));
});
