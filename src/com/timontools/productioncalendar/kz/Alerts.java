package com.timontools.productioncalendar.kz;

import android.app.*;
import android.content.*;
import android.util.AtomicFile;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.*;

public final class Alerts extends BroadcastReceiver {
 static final String CHANNEL="calendar_reminders", FIRE=Policy.APP+".REMIND";
 static AtomicFile store(Context c){return new AtomicFile(new File(c.getNoBackupFilesDir(),"alerts.json"));}
 static JSONObject read(Context c)throws Exception{
  AtomicFile f=store(c);
  if(!f.getBaseFile().exists())return new JSONObject().put("revision",-1).put("items",new JSONArray()).put("sent",new JSONObject());
  return new JSONObject(new String(f.readFully(),StandardCharsets.UTF_8));
 }
 static void save(Context c,JSONObject db)throws Exception{
  AtomicFile f=store(c);FileOutputStream out=f.startWrite();
  try{out.write(db.toString().getBytes(StandardCharsets.UTF_8));f.finishWrite(out);}
  catch(Exception e){f.failWrite(out);throw e;}
 }
 static long at(JSONObject o)throws Exception{return Policy.instant(o.getString("id"),o.getString("when"),o.getString("zone"));}
 static String token(JSONObject o)throws Exception{return o.getString("id")+"|"+o.getString("when")+"|"+o.getString("zone");}
 static PendingIntent pending(Context c,String id,long rev){
  Intent i=new Intent(c,Alerts.class).setAction(FIRE).putExtra("id",id).putExtra("rev",rev);
  return PendingIntent.getBroadcast(c,54,i,PendingIntent.FLAG_IMMUTABLE|PendingIntent.FLAG_UPDATE_CURRENT);
 }
 static boolean enabled(Context c){
  NotificationManager n=c.getSystemService(NotificationManager.class);
  n.createNotificationChannel(new NotificationChannel(CHANNEL,"Напоминания",NotificationManager.IMPORTANCE_DEFAULT));
  return n.areNotificationsEnabled()&&n.getNotificationChannel(CHANNEL).getImportance()!=0;
 }
 static synchronized String sync(Context c,String data){
  try{
   if(data==null||data.length()>1500000)throw new IOException();
   JSONObject db=new JSONObject(data),old=read(c);
   long rev=db.getLong("revision");
   if(rev<0||rev<old.getLong("revision"))throw new IOException();
   JSONArray a=db.getJSONArray("items");Set<String> ids=new HashSet<>();
   for(int j=0;j<a.length();j++){
    JSONObject o=a.getJSONObject(j);at(o);String label=o.getString("label");
    if(!ids.add(o.getString("id"))||label.trim().isEmpty()||label.length()>100)throw new IOException();
   }
   db.put("sent",old.getJSONObject("sent"));
   db.put("expired",old.optJSONObject("expired"));
   db.put("retryAfter",old.optLong("retryAfter"));
   db.put("order",old.optJSONArray("order"));
   save(c,db);
   return schedule(c,db,null);
  }catch(Exception e){return "Не удалось обновить напоминания. Проверьте дату, время и разрешения.";}
 }
 static boolean notifyOne(Context c,JSONObject item){
  try{
   if(!enabled(c))return false;
   String id=item.getString("id");
   PendingIntent open=PendingIntent.getActivity(c,0,new Intent(c,MainActivity.class),PendingIntent.FLAG_IMMUTABLE);
   Notification n=new Notification.Builder(c,CHANNEL).setSmallIcon(R.drawable.app_icon)
    .setContentTitle("Календарь · "+id).setContentText(item.getString("label"))
    .setVisibility(Notification.VISIBILITY_PRIVATE).setOnlyAlertOnce(true)
    .setContentIntent(open).setAutoCancel(true).build();
   c.getSystemService(NotificationManager.class).notify(id,1,n);
   return true;
  }catch(Exception failure){return false;}
 }
 static String schedule(Context c,JSONObject db,Intent event)throws Exception{
  AlarmManager am=c.getSystemService(AlarmManager.class);
  long rev=db.getLong("revision");
  JSONArray a=db.getJSONArray("items");
  ReminderQueue q=new ReminderQueue();
  q.retryAfter=db.optLong("retryAfter");
  JSONArray order=db.optJSONArray("order");
  if(order!=null)for(int j=0;j<order.length();j++)q.order.add(order.getString(j));
  JSONObject sent=db.getJSONObject("sent"),expired=db.optJSONObject("expired");
  if(expired==null)expired=new JSONObject();
  Map<String,JSONObject> items=new HashMap<>();
  for(int j=0;j<a.length();j++){
   JSONObject item=a.getJSONObject(j);
   String key=token(item);
   items.put(key,item);q.active.put(key,at(item));
   if(sent.has(key))q.sent.add(key);
   if(expired.has(key))q.expired.add(key);
  }
  boolean callback=event!=null&&FIRE.equals(event.getAction());
  if(callback&&!q.accepts(rev,event.getLongExtra("rev",-1),event.getStringExtra("id")))return "";
  // Resume, edits and restoration can race a delayed FIRE. Always reconcile
  // still-active due entries before replacing the single wakeup.
  boolean allowed=enabled(c);
  q.run(System.currentTimeMillis(),allowed,k->notifyOne(c,items.get(k)));
  for(String key:q.sent)sent.put(key,true);
  for(String key:q.expired)expired.put(key,true);
  db.put("expired",expired).put("retryAfter",q.retryAfter).put("order",new JSONArray(q.order));
  save(c,db);
  if(q.nextKey==null)am.cancel(pending(c,"",rev));
  else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP,q.next,pending(c,q.nextKey,rev));
  String status=allowed?"Приблизительное время. Возможна задержка.":"Уведомления выключены. Разрешите в настройках.";
  if(q.pending>0)status+=" Ожидают отправки · "+q.pending+".";
  return status+" Через час пропускаются · "+q.expired.size()+" пропущено.";
 }
 @Override public void onReceive(Context c,Intent i){
  synchronized(Alerts.class){try{schedule(c,read(c),i);}catch(Exception ignored){}}
 }
}
