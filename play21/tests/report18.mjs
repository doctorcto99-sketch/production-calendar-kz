import {normFor} from "../assets/forecast.mjs";
const months="Январь Февраль Март Апрель Май Июнь Июль Август Сентябрь Октябрь Ноябрь Декабрь".split(" ");
console.log("\uFEFFГод;Месяц;Календарные дни;5/2 дни;5/2 ч при 40;5/2 ч при 36;6/1 дни;6/1 ч при 40;6/1 ч при 36;Статус");
for(let y=2028;y<=2035;y++){
 const sums=Array(7).fill(0);
 const print=(month,a)=>console.log([y,month,...a.map(v=>String(Math.round(v*10)/10).replace(".",",")),"Прогноз без Курбан-айта и дополнительных переносов"].join(";"));
 for(let m=0;m<12;m++){
  const a=normFor(y,m,"std",40),b=normFor(y,m,"six",40);
  const row=[a.calendar,a.days,a.h40,a.h36,b.days,b.h40,b.h36];
  row.forEach((x,i)=>sums[i]+=x);
  print(months[m],row);
 }
 print("Год",sums);
}
