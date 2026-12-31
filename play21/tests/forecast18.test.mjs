import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {classify,scheduledDailyHours,monthBounds,officialNorm,YEAR_BALANCES,iso,premiumCalc,isHoliday} from "../assets/calendar.mjs";
import {activate,state,createEdition,usingEdition,normFor,warning} from "../assets/forecast.mjs";
import releases from "../assets/bulletins.mjs";
const data=JSON.parse(readFileSync(new URL("./ministry18.json",import.meta.url)));
const modes=["std","six"],D=86400000;
test("Ministry XLS 2025–27: 144 monthly and 12 annual hours, days, daily classifications",()=>{
 for(const y of [2025,2026,2027]){
  assert.equal(YEAR_BALANCES[y].sha256,data[y].sha256);
  for(const mode of modes)for(const week of [40,36]){
   const ix=(week===40?2:6)+(mode==="six"?2:0);
   let days=0,h=0;
   for(let m=0;m<12;m++){
    const expected=data[y].rows[m],norm=officialNorm(m,mode,week,y),[a,b]=monthBounds(y,m);
    let count=0,minutes=0;
    for(let t=a;t<=b;t+=D){
     const amount=scheduledDailyHours(t,mode,{week,forecast:true});
     if(amount>0)count++;
     minutes+=Math.round(amount*60);
    }
    assert.equal(count,expected[ix]);assert.equal(norm.days,count);
    assert.equal(minutes,Math.round(expected[ix+1]*60));assert.equal(Math.round(norm.hours*60),minutes);
    days+=count;h+=minutes;
   }
   assert.equal(days,data[y].rows[12][ix]);assert.equal(h,Math.round(60*data[y].rows[12][ix+1]));
  }
 }
 for(const [date,kind] of [["2025-08-30","holiday"],["2026-03-15","off"],["2026-08-30","off"],["2027-03-15","holiday"],["2027-08-30","work"]])
  assert.equal(classify(Date.parse(date),"std",{}).kind,kind);
 for(const item of releases[0].records)for(const mode of modes.filter(m=>m===item.mode||item.mode==="both")){
  assert.equal(classify(Date.parse(item.date),mode,{}).kind,item.type==="swap"?"work":"holiday");
  if(item.to)assert.equal(classify(Date.parse(item.to),mode,{}).kind,"transfer");
 }
});
test("2028–2035 and 2100: independent counts with substitute queue and Saturday lengths",()=>{
 for(const y of [2028,2029,2030,2031,2032,2033,2034,2035,2100])for(const mode of modes){
  let pending=0,total=0,stat=0,rest=0;
  for(let m=0;m<12;m++){
   const [a,b]=monthBounds(y,m);let days=0,h=0;
   for(let t=a;t<=b;t+=D){
    const dow=new Date(t).getUTCDay(),s=iso(t).slice(5);
    const weekend=dow===0||(mode==="std"&&dow===6);
    const fixed="01-01 01-02 03-08 03-15 03-21 03-22 03-23 05-01 05-07 05-09 07-06 10-25 12-16".split(" ").includes(s);
    let kind;
    if(fixed){stat++;if(weekend)pending++;kind="holiday"}
    else if(s==="01-07"){kind="holiday";rest++}
    else if(weekend)kind="off";
    else if(pending){kind="transfer";pending--}
    else{kind="work";days++;h+=mode==="std"?8:dow===6?5:7}
    const d=classify(t,mode,{forecast:true});
    assert.equal(d.kind,kind,iso(t));assert.equal(d.estimated,true);total++;
   }
   assert.equal(officialNorm(m,mode,40,y),null);
   assert.equal(normFor(y,m,mode,40).hours,h);assert.equal(normFor(y,m,mode,36).hours,days*(mode==="std"?72:60)/10);
   assert.equal(normFor(y,m,mode,40).days,days);
  }
  assert.equal(stat,13);assert.equal(rest,1);assert.equal(pending,0);
  assert.equal(total,[2028,2032].includes(y)?366:365);assert.match(warning(y),/Курбан-айт пока не учтён/);
 }
});
test("2028 holidays, no religious transfer, shift & paid override independent",()=>{
 const day=Date.parse("2028-01-01"),c={mode:"shift",forecast:true,anchor:"2028-01-01",on:22,off:22,hours:12,phase:"work"};
 assert.equal(classify(day,"shift",c).kind,"work");assert.equal(isHoliday(iso(day)),true);
 assert.equal(classify(day+2*D,"std",{forecast:true}).kind,"transfer");
 assert.equal(classify(day+3*D,"six",{forecast:true}).kind,"work");
 assert.equal(isHoliday(iso(day+2*D)),false);
 assert.equal(classify(Date.parse("2029-01-08"),"std",{forecast:true}).kind,"work");
 const p={holidayEnabled:true,weekendEnabled:true,multiplier:1.5,worked:{"2028-01-01":8}};
 const r=premiumCalc(day,day,"shift",c,p,1500);
 assert.equal(r.holiday,8);assert.equal(r.adjust,-4);assert.equal(r.extra,6000);
 p.worked["2028-01-01"]=0;assert.equal(premiumCalc(day,day,"shift",c,p,1500).extra,0);
});
const sample={date:"2028-02-05",to:"2028-03-01",revision:2,mode:"std",type:"swap",basis:"Synthetic test",source:releases[0].records[0].source};
const second=r=>({revision:2,records:[...releases[0].records.map(x=>({...x,revision:2})),r]});
test("Atomic update, only affected months, stale/invalid revisions and quota failure",()=>{
 let raw=null;const storage={getItem:()=>raw,setItem:(_,s)=>{raw=s}};
 activate(releases,storage);
 const before=raw, ledger=[...releases,second(sample)];
 for(const bad of [{to:"2028-02-30"},{to:"2028-03-15"},{revision:5},{source:"http://example.invalid"},{date:"2028-02-04"}]){
  const res=activate([...releases,second({...sample,...bad})],storage);
  assert.equal(res.error,true);assert.equal(res.current.revision,1);assert.equal(raw,before);
 }
 const failed=activate(ledger,{getItem:()=>raw,setItem(){throw Error("quota")}});
 assert.equal(failed.current.revision,1);assert.equal(failed.error,true);
 const {current,previous}=activate(ledger,storage);
 assert.deepEqual(current.changed,["2028-02std","2028-03std"]);
 assert.equal(current.norm("2028-02","six"),previous.norm("2028-02","six"));
 assert.equal(current.norm("2028-04","std"),previous.norm("2028-04","std"));
 assert.equal(current.norm("2028-02","std").h40,176);
 assert.equal(current.norm("2028-03","std").h40,136);
 assert.equal(activate(ledger,storage).previous.revision,1);
 const c={forecast:true,mode:"std",days:{"2028-02-05":{status:"training",plan:11}}},t=Date.parse(sample.date);
 const saved=JSON.stringify(c);
 for(const v of [previous,current])usingEdition(v,()=>assert.equal(scheduledDailyHours(t,"std",c),11));
 assert.equal(JSON.stringify(c),saved);
});
test("Religious day fixture has no substitute, even on Sunday",()=>{
 const {to,...r}=sample;
 const v=createEdition(state.current,second({...r,mode:"both",type:"religious",date:"2028-02-06"}));
 for(const m of modes){assert.equal(v.day("2028-02-06",m).kind,"holiday");assert.equal(v.day("2028-02-07",m).kind,"work")}
});
