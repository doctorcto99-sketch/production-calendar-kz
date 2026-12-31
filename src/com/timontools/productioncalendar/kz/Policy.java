package com.timontools.productioncalendar.kz;

import java.net.URI;
import java.time.*;
import java.util.Set;
import java.io.IOException;
import java.security.MessageDigest;
import java.util.Locale;

final class Policy {
 static final String APP="com.timontools.productioncalendar.kz";
 static final String ASSET="production-calendar-kz-universal.apk";
 static final String PATH="doctorcto99-sketch/production-calendar-kz";
 static final String REPO="https://github.com/"+PATH;
 static final String LATEST="https://api.github.com/repos/"+PATH+"/releases/latest";
 static final String ISSUES=REPO+"/issues";
 static final String TAG="v(0|[1-9][0-9]{0,5})\\.(0|[1-9][0-9]{0,5})\\.(0|[1-9][0-9]{0,5})";
 static boolean external(String url){return REPO.equals(url)||ISSUES.equals(url);}
 static boolean stable(String tag,boolean draft,boolean prerelease){
  return !draft&&!prerelease&&tag!=null&&tag.matches(TAG);
 }
 static boolean newer(String tag,String current){
  if(!stable(tag,false,false)||!stable("v"+current,false,false))return false;
  String[] a=tag.substring(1).split("\\."),b=current.split("\\.");
  for(int i=0;i<3;i++){
   int x=Integer.parseInt(a[i]),y=Integer.parseInt(b[i]);
   if(x!=y)return x>y;
  }
  return false;
 }
 static String assetUrl(String tag){return REPO+"/releases/download/"+tag+"/"+ASSET;}
 static boolean releaseAsset(String tag,String name,String address,String state,long size,String digest){
  return stable(tag,false,false)&&ASSET.equals(name)&&assetUrl(tag).equals(address)
    &&"uploaded".equals(state)&&size>0&&size<=LIMIT&&digest!=null&&digest.matches("sha256:[a-f0-9]{64}");
 }
 static boolean noRelease(int status,boolean asset){return !asset&&status==404;}
 static final long LIMIT=128L*1024*1024;
 static long instant(String id,String when,String zone){
  if(!id.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")||LocalDate.parse(id).getYear()<1991||
     LocalDate.parse(id).getYear()>2100||!when.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}")||
     !("device".equals(zone)||"Asia/Almaty".equals(zone)))throw new IllegalArgumentException();
  ZoneId z="device".equals(zone)?ZoneId.systemDefault():ZoneId.of(zone);
  LocalDateTime local=LocalDateTime.parse(when);
  if(local.getYear()<1991||local.getYear()>2100||z.getRules().getValidOffsets(local).isEmpty())throw new IllegalArgumentException();
  return local.atZone(z).toInstant().toEpochMilli();
 }
 static boolean due(long now,long at,boolean delivered,long active,long revision){
  return active==revision&&!delivered&&at<=now&&now-at<3600000;
 }
 static boolean redirect(URI u){
  return "https".equals(u.getScheme())&&"release-assets.githubusercontent.com".equals(u.getRawAuthority())
   &&u.getRawFragment()==null&&u.getRawPath().matches("/github-production-release-asset/1519049764/[A-Za-z0-9_-]+")&&u.normalize().equals(u);
 }
 static boolean upgrade(String pkg,long current,long candidate,int sdk,int min,Set<String> installed,Set<String> apk){
  return APP.equals(pkg)&&candidate>current&&min<=sdk&&!installed.isEmpty()&&installed.equals(apk);
 }
 static boolean response(int code,long size,long limit){return code==200&&size<=limit;}
 static boolean space(long available,long size){return size>0&&size<=LIMIT&&available>=size*2+1048576;}
 static boolean complete(long expected,long count,String digest,String actual){
  return count>0&&count<=LIMIT&&expected==count&&digest.matches("sha256:[a-f0-9]{64}")&&digest.equals("sha256:"+actual);
 }
 static String hex(byte[] hash){
  StringBuilder s=new StringBuilder();for(byte b:hash)s.append(String.format(Locale.ROOT,"%02x",b&255));return s.toString();
 }
 static void budget(long elapsed,long bytes,long limit)throws IOException{
  if(elapsed>120000||elapsed<0||bytes>limit)throw new IOException();
 }
}
