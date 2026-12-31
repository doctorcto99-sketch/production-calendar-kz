package com.timontools.productioncalendar.kz;
import java.net.URI;
import java.time.*;
import java.util.*;
import java.io.IOException;
public final class PolicyTest {
 static int count;
 static void check(boolean ok){if(!ok)throw new AssertionError(count);count++;}
 static void invalid(Runnable r){try{r.run();throw new AssertionError();}catch(RuntimeException expected){count++;}}
 public static void main(String[] args)throws Exception{
  String day="2027-01-05",time=day+"T08:30",zone="Asia/Almaty";
  long target=Policy.instant(day,time,zone);
  check(target==Instant.parse("2027-01-05T03:30:00Z").toEpochMilli());
  TimeZone.setDefault(TimeZone.getTimeZone("UTC"));
  long a=Policy.instant(day,time,"device");
  TimeZone.setDefault(TimeZone.getTimeZone("Asia/Tokyo"));
  check(a!=Policy.instant(day,time,"device"));
  check(target==Policy.instant(day,time,zone));
  invalid(()->Policy.instant(day,"2027-02-29T10:30",zone));
  invalid(()->Policy.instant(day,"2027-01-05T24:01",zone));
  invalid(()->Policy.instant(day,time,"private"));
  invalid(()->Policy.instant("bad",time,zone));
  check(Policy.due(target,target,false,1,1));check(!Policy.due(target,target,true,1,1));
  check(!Policy.due(target,target,false,2,1));check(!Policy.due(target-1,target,false,1,1));
  check(!Policy.due(target+3600000,target,false,1,1));
  Set<String> sig=Collections.singleton("A"),bad=Collections.singleton("B");
  for(int sdk:new int[]{26,28,31,33,34,35}){
   check(Policy.upgrade(Policy.APP,10,11,sdk,26,sig,sig));
   check(!Policy.upgrade(Policy.APP,10,10,sdk,26,sig,sig));
   check(!Policy.upgrade(Policy.APP,10,9,sdk,26,sig,sig));
   check(!Policy.upgrade(Policy.APP,10,11,sdk,sdk+1,sig,sig));
   check(!Policy.upgrade(Policy.APP,10,11,sdk,26,sig,bad));
   check(!Policy.upgrade(Policy.APP+".test",10,11,sdk,26,sig,sig));
  }
  String path="/github-production-release-asset/1519049764/abc?mock=1",host="release-assets.githubusercontent.com";
  check(Policy.redirect(URI.create("https://"+host+path)));
  for(String base:new String[]{"http://"+host,"https://"+host+".test","https://"+host+"@evil.test","https://"+host+":80","https://example.org","https://"+host+"/bad"})
   check(!Policy.redirect(URI.create(base+path)));
  String hash="ab".repeat(32);
  check(Policy.complete(12,12,"sha256:"+hash,hash));
  check(!Policy.complete(12,11,"sha256:"+hash,hash));
  check(!Policy.complete(12,12,"sha256:"+hash,"ff".repeat(32)));
  check(!Policy.complete(12,12,"",""));
  check(!Policy.complete(Policy.LIMIT+1,Policy.LIMIT+1,"sha256:"+hash,hash));
  for(int code:new int[]{403,429,500,301,0})check(!Policy.response(code,50,100));
  check(Policy.response(200,-1,100));check(!Policy.response(200,101,100));
  check(!Policy.space(120,100));check(Policy.space(1049000,100));
  try{Policy.budget(120001,12,100);throw new AssertionError();}catch(IOException expected){count++;}
  try{Policy.budget(10,101,100);throw new AssertionError();}catch(IOException expected){count++;}
  System.out.println(count+" JVM policy checks PASS");
 }
}
