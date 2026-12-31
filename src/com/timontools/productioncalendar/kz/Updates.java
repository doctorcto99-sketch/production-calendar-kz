package com.timontools.productioncalendar.kz;

import android.app.*;
import android.content.*;
import android.content.pm.*;
import android.net.Uri;
import android.os.Build;
import android.os.SystemClock;
import android.provider.Settings;
import android.widget.Toast;
import java.io.*;
import java.net.URI;
import java.security.MessageDigest;
import java.util.*;
import java.util.concurrent.atomic.AtomicBoolean;
import javax.net.ssl.HttpsURLConnection;
import org.json.*;

final class Updates {
 // Enable only after independent verification of the public repository.
 static final boolean PUBLIC=false;
 static final String PATH="doctorcto99-sketch/production-calendar-kz";
 static final String REPO="https://github.com/"+PATH;
 static final String LATEST="https://api.github.com/repos/"+PATH+"/releases/latest";
 static final AtomicBoolean busy=new AtomicBoolean();
 static SharedPreferences state(Context c){return c.getSharedPreferences("installer",Context.MODE_PRIVATE);}
 static void msg(Context c,String m){Toast.makeText(c,m,Toast.LENGTH_LONG).show();}
 static long version(PackageInfo info){return Build.VERSION.SDK_INT>=28?info.getLongVersionCode():info.versionCode;}
 static int flags(){return Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;}
 static Set<String> certs(PackageInfo p)throws Exception{
  Signature[] sigs=Build.VERSION.SDK_INT>=28?p.signingInfo.getApkContentsSigners():p.signatures;
  Set<String> result=new HashSet<>();
  for(Signature s:sigs)result.add(Policy.hex(MessageDigest.getInstance("SHA-256").digest(s.toByteArray())));
  return result;
 }
 static void verify(Activity a){
  long expected=state(a).getLong("target",0);
  if(expected==0)return;
  try{
   PackageManager pm=a.getPackageManager();
   if(version(pm.getPackageInfo(Policy.APP,0))==expected){
    state(a).edit().clear().apply();msg(a,"Новая версия установлена");
   }else if(pm.getPackageInstaller().getSessionInfo(state(a).getInt("session",-1))==null){
    state(a).edit().clear().apply();msg(a,"Обновление не установлено");
   }
  }catch(Exception ignored){}
 }
 static String fetch(String address,OutputStream out,long max,boolean asset)throws Exception{
  URI uri=URI.create(address);long start=SystemClock.elapsedRealtime();
  for(int k=0;k<=1;k++){
   HttpsURLConnection h=(HttpsURLConnection)uri.toURL().openConnection();
   try{
    h.setConnectTimeout(10000);h.setReadTimeout(15000);h.setInstanceFollowRedirects(false);
    h.setUseCaches(false);h.setRequestProperty("Accept-Encoding","identity");
    h.setRequestProperty("User-Agent","ProductionCalendarKZ");
    int code=h.getResponseCode();
    if(asset&&k==0&&(code==302||code==307)){
     uri=URI.create(h.getHeaderField("Location"));
     if(!Policy.redirect(uri))throw new IOException();
     continue;
    }
    if(!Policy.response(code,h.getContentLengthLong(),max))throw new IOException();
    MessageDigest md=MessageDigest.getInstance("SHA-256");
    long count=0;byte[] buf=new byte[32768];
    try(InputStream in=h.getInputStream()){
     int n;while((n=in.read(buf))!=-1){
      count+=n;Policy.budget(SystemClock.elapsedRealtime()-start,count,max);
      out.write(buf,0,n);md.update(buf,0,n);
     }
    }
    return Policy.hex(md.digest());
   }finally{h.disconnect();}
  }
  throw new IOException();
 }
 static void check(Activity a){
  if(!PUBLIC||state(a).contains("target")||!busy.compareAndSet(false,true))return;
  msg(a,"Проверяем GitHub Releases…");
  new Thread(()->{
   try{
    ByteArrayOutputStream out=new ByteArrayOutputStream();fetch(LATEST,out,1048576,false);
    JSONObject release=new JSONObject(out.toString("UTF-8"));
    String tag=release.getString("tag_name");
    if(release.getBoolean("draft")||release.getBoolean("prerelease")||!tag.matches("v[0-9]{1,6}\\.[0-9]{1,6}\\.[0-9]{1,6}"))throw new IOException();
    String url=REPO+"/releases/download/"+tag+"/"+Policy.ASSET;
    JSONArray list=release.getJSONArray("assets");JSONObject asset=null;
    for(int i=0;i<list.length();i++){
     JSONObject entry=list.getJSONObject(i);
     if(Policy.ASSET.equals(entry.getString("name"))){
      if(asset!=null||!url.equals(entry.getString("browser_download_url"))||!"uploaded".equals(entry.getString("state")))throw new IOException();
      asset=entry;
     }
    }
    if(asset==null)throw new IOException();
    String digest=asset.getString("digest");long size=asset.getLong("size");
    if(size<=0||size>Policy.LIMIT||!digest.matches("sha256:[a-f0-9]{64}"))throw new IOException();
    String notes=release.optString("body","");String body=notes.substring(0,Math.min(4000,notes.length()));
    String current=a.getPackageManager().getPackageInfo(Policy.APP,0).versionName;
    a.runOnUiThread(()->{
     if(a.isDestroyed()||a.isFinishing())return;
     if(tag.equals("v"+current)){msg(a,"Установлена текущая версия");return;}
     new AlertDialog.Builder(a).setTitle("Релиз "+tag).setMessage(body+"\n\n"+size/1024+" КБ")
      .setNegativeButton("Отмена",null).setPositiveButton("Скачать и проверить",(d,w)->download(a,url,size,digest,tag)).show();
    });
   }catch(Exception e){a.runOnUiThread(()->msg(a,"Проверка недоступна. Повторите позже."));}
   finally{busy.set(false);}
  }).start();
 }
 static void download(Activity a,String url,long size,String digest,String tag){
  if(!PUBLIC||state(a).contains("target")||!busy.compareAndSet(false,true))return;
  new Thread(()->{
   File part=new File(a.getCacheDir(),"calendar.part"),f=new File(a.getCacheDir(),"calendar-verified.apk");boolean handed=false;
   try{
    if(!Policy.space(f.getParentFile().getUsableSpace(),size))throw new IOException();
    String actual;
    try(FileOutputStream out=new FileOutputStream(part)){actual=fetch(url,out,size,true);out.getFD().sync();}
    if(!Policy.complete(size,part.length(),digest,actual)||!part.renameTo(f))throw new IOException();
    PackageManager pm=a.getPackageManager();
    PackageInfo now=pm.getPackageInfo(Policy.APP,flags()),other=pm.getPackageArchiveInfo(f.getPath(),flags());
    if(other==null||!tag.equals("v"+other.versionName)||!Policy.upgrade(other.packageName,version(now),version(other),Build.VERSION.SDK_INT,other.applicationInfo.minSdkVersion,certs(now),certs(other)))throw new IOException();
    a.runOnUiThread(()->{
     if(a.isDestroyed()||a.isFinishing()){f.delete();busy.set(false);return;}
     boolean allowed=pm.canRequestPackageInstalls();
     new AlertDialog.Builder(a).setTitle(allowed?"Установить "+tag+"?":"Нужно разрешение Android")
      .setMessage(allowed?"Проверены пакет, версия, размер, SHA-256 и подпись.":"Разрешите установку из этого приложения, затем повторите проверку.")
      .setNegativeButton("Отмена",null).setOnDismissListener(d->{if(!installing){f.delete();busy.set(false);}})
      .setPositiveButton(allowed?"Продолжить":"Настройки",(d,w)->{
       if(allowed){installing=true;new Thread(()->install(a,f,version(other),digest)).start();}
       else try{a.startActivity(new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,Uri.parse("package:"+Policy.APP)));}catch(Exception e){msg(a,"Откройте настройки Android");}
      }).show();
    });handed=true;
   }catch(Exception e){a.runOnUiThread(()->msg(a,"Загрузка или проверка не прошла. Установка отменена."));}
   finally{part.delete();if(!handed){f.delete();busy.set(false);}}
  }).start();
 }
 static volatile boolean installing;
 static void install(Activity a,File f,long code,String digest){
  PackageInstaller pi=a.getPackageManager().getPackageInstaller();int id=-1;
  try{
   PackageInstaller.SessionParams params=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);
   params.setAppPackageName(Policy.APP);params.setSize(f.length());
   if(Build.VERSION.SDK_INT>=31)params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
   id=pi.createSession(params);
   try(PackageInstaller.Session session=pi.openSession(id)){
    MessageDigest md=MessageDigest.getInstance("SHA-256");
    try(InputStream in=new FileInputStream(f);OutputStream out=session.openWrite("base.apk",0,f.length())){
     byte[] buf=new byte[32768];int n;while((n=in.read(buf))!=-1){out.write(buf,0,n);md.update(buf,0,n);}session.fsync(out);
    }
    if(!digest.equals("sha256:"+Policy.hex(md.digest()))||code<=version(a.getPackageManager().getPackageInfo(Policy.APP,0)))throw new IOException();
    Intent callback=new Intent(a,InstallResult.class).setAction(Policy.APP+".RESULT");
    PendingIntent pending=PendingIntent.getBroadcast(a,id,callback,PendingIntent.FLAG_UPDATE_CURRENT|(Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0));
    if(!state(a).edit().putLong("target",code).putInt("session",id).commit())throw new IOException();
    session.commit(pending.getIntentSender());
   }
  }catch(Exception e){
   if(id>=0)try{pi.abandonSession(id);}catch(Exception ignored){}
   state(a).edit().clear().apply();a.runOnUiThread(()->msg(a,"Установка не началась"));
  }finally{f.delete();installing=false;busy.set(false);}
 }
}
