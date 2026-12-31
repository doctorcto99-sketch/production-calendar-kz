package com.timontools.productioncalendar.kz;
import java.net.URI;
import java.util.*;
import java.io.IOException;
public class Release16Test {
 static int n;
 static void ok(boolean value){if(!value)throw new AssertionError(n);n++;}
 public static void main(String[]args)throws Exception{
  String repo="https://github.com/doctorcto99-sketch/production-calendar-kz";
  String tag="v1.2.2",name="production-calendar-kz-universal.apk",url=repo+"/releases/download/"+tag+"/"+name;
  String d="sha256:"+"ab".repeat(32);
  ok(Policy.LATEST.equals("https://api.github.com/repos/doctorcto99-sketch/production-calendar-kz/releases/latest"));
  ok(Policy.external(repo)&&Policy.external(repo+"/issues")&&!Policy.external(repo+"/issues?body=anything"));
  ok(Policy.noRelease(404,false)&&!Policy.noRelease(404,true)&&!Policy.noRelease(403,false));
  ok(Policy.newer(tag,"1.2.1")&&Policy.newer("v1.10.0","1.9.9"));
  for(String t:new String[]{"v1.2.0","v1.2.1","v1.2.2-beta","v1.2.2/..","v01.2.2"})ok(!Policy.newer(t,"1.2.1"));
  ok(!Policy.stable(tag,true,false)&&!Policy.stable(tag,false,true));
  ok(Policy.releaseAsset(tag,name,url,"uploaded",45,d));
  for(String u:new String[]{url.replace("github.com","example.com"),url.replace("https","http"),url+"?url=x",url.replace("v1.2.2","v2.2.2"),url.replace("sketch","test")})ok(!Policy.releaseAsset(tag,name,u,"uploaded",45,d));
  ok(!Policy.releaseAsset(tag,name+".zip",url,"uploaded",45,d));
  ok(!Policy.releaseAsset(tag,name,url,"pending",45,d));
  ok(!Policy.releaseAsset(tag,name,url,"uploaded",0,d));
  ok(!Policy.releaseAsset(tag,name,url,"uploaded",Policy.LIMIT+1,d));
  ok(!Policy.releaseAsset(tag,name,url,"uploaded",45,""));
  ok(!Policy.complete(45,45,d,"cc".repeat(32))&&!Policy.complete(45,44,d,d.substring(7)));
  String redirect="https://release-assets.githubusercontent.com/github-production-release-asset/1519049764/abc-123?test=1";
  ok(Policy.redirect(URI.create(redirect)));
  for(String u:new String[]{redirect.replace("1519049764","123"),redirect.replace("abc-123",".."),redirect.replace("abc-123","%2e%2e")})ok(!Policy.redirect(URI.create(u)));
  Set<String> installed=Set.of("installed");
  ok(!Policy.upgrade("com.timontools.other",16,17,35,26,installed,installed));
  ok(!Policy.upgrade(Policy.APP,16,17,35,26,installed,Set.of("foreign")));
  ok(!Policy.upgrade(Policy.APP,16,17,35,26,Set.of(),Set.of()));
  ok(!Policy.upgrade(Policy.APP,16,16,35,26,installed,installed));
  ok(!Policy.upgrade(Policy.APP,16,15,35,26,installed,installed));
  try{Policy.budget(120001,45,45);throw new AssertionError();}catch(IOException e){n++;}
  System.out.println(n+" release policy checks PASS");
 }
}
