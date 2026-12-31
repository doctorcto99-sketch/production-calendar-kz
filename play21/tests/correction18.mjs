// This module runs only against a scratch copy. Never ship the synthetic table.
import {cpSync,writeFileSync,mkdtempSync,rmSync} from "node:fs";
import {tmpdir} from "node:os";
import {execFileSync} from "node:child_process";
import data from "../assets/bulletins.mjs";
const tmp=mkdtempSync(tmpdir()+"/revision18-");
try{
 const env={stdio:"inherit"},history=tmp+"/case.json";
 execFileSync(process.execPath,["tests/entry18.mjs","assets","",history],env);
 cpSync("assets",tmp+"/assets",{recursive:true});
 const second={revision:2,records:[...data[0].records.map(r=>({...r,revision:2})),{date:"2028-02-05",to:"2028-03-01",mode:"std",type:"swap",revision:2,basis:"Синтетический тест",source:data[0].records[0].source}]};
 writeFileSync(tmp+"/assets/bulletins.mjs","export default "+JSON.stringify([...data,second]));
 execFileSync(process.execPath,["tests/entry18.mjs",tmp+"/assets",history],env);
}finally{rmSync(tmp,{recursive:true,force:true})}
