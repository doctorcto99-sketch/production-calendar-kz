import assert from "node:assert/strict";
const {classify,scheduledDailyHours,officialNorm,iso}=await import("../assets/calendar.mjs");
const base={forecast:true,anchor:"2027-01-01",phase:"work",on:22,off:22,hours:12};
let ix=365;
for(let y of [2028,2029,2030]){
 const totals={std:[0,0,0],six:[0,0,0],shift:[0,0,0]};
 for(let t=Date.UTC(y,0,1);t<Date.UTC(y+1,0,1);t+=864e5,ix++){
  const day=new Date(t).getUTCDay();
  for(const mode of Object.keys(totals)){
   const c={...base,mode},[active,h40,h36]=mode==='shift'?[ix%44<22,12,12]:mode==='std'?[classify(t,mode,base).kind==='work',8,7.2]:[classify(t,mode,base).kind==='work',day===6?5:7,6];
   const r=classify(t,mode,c);
   assert.equal(r.kind==='work',active);
   if(mode!=='shift')assert.equal(r.estimated,true);
   assert.equal(scheduledDailyHours(t,mode,c),active?h40:0);
   assert.equal(scheduledDailyHours(t,mode,{...c,week:36}),active?h36:0);
   if(active){totals[mode][0]++;totals[mode][1]+=h40;totals[mode][2]+=Math.round(h36*10)}
  }
 }
 for(const mode of ['std','six'])for(let m=0;m<12;m++)for(const week of [40,36])assert.equal(officialNorm(m,mode,week,y),null);
 for(const a of Object.values(totals))a[2]/=10;
 assert.deepEqual([totals.std[0],totals.std[1],totals.six[0],totals.six[1]],[[246,1968,299,1991],[248,1984,300,1996],[247,1976,299,1993]][y-2028]);
 console.log(y,totals);
}
const c={...base,mode:'std',days:{'2028-01-08':{status:'work',plan:8},'2028-01-10':{status:'off',plan:0}}};
for(const [d,k] of [['2028-01-08','work'],['2028-01-10','off']]){
 assert.equal(classify(Date.parse(d),'std',c).kind,k);
 assert.notEqual(classify(Date.parse(d),'std',base).kind,k);
}
assert.equal(iso(Date.UTC(2028,1,29)),'2028-02-29');
console.log("1096 dates x3, 144 absent official norms, leap and hypothetical personal swap PASS");
