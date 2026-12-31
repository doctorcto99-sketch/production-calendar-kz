package com.timontools.productioncalendar.kz;

import java.util.*;

// No Android dependencies: tests exercise the same transitions as the receiver.
final class ReminderQueue {
 static final long GRACE=3600000L, PAUSE=60000L;
 static final int LIMIT=5;
 interface Post { boolean post(String key); }
 final Map<String,Long> active=new HashMap<>();
 final Set<String> sent=new HashSet<>(), expired=new HashSet<>();
 final LinkedHashSet<String> order=new LinkedHashSet<>();
 long retryAfter, next=Long.MAX_VALUE;
 String nextKey;
 int pending;
 boolean accepts(long revision,long callback,String key){
  return revision==callback && active.containsKey(key) && !sent.contains(key) && !expired.contains(key);
 }
 void run(long now,boolean allowed,Post post){
  pending=0; next=Long.MAX_VALUE; nextKey=null;
  List<String> ordered=new ArrayList<>(active.keySet());
  Collections.sort(ordered,Comparator.comparingLong((String k)->active.get(k)).thenComparing(k->k));
  // Do not keep a cooldown from a wall clock that has moved backwards.
  if(retryAfter>now+PAUSE)retryAfter=0;
  // Keep the old FIFO ahead of newly due entries, dropping edits and cancellations.
  Set<String> due=new LinkedHashSet<>();
  for(String key:ordered){
   if(sent.contains(key)||expired.contains(key))continue;
   long time=active.get(key);
   if(time<now-GRACE){expired.add(key);continue;}
   if(time<=now)due.add(key);
   else if(allowed&&time<next){next=time;nextKey=key;}
  }
  order.retainAll(due);
  order.addAll(due);
  int attempts=0;
  if(allowed&&now>=retryAfter){
   // Snapshot ensures one attempt per key per batch even when failures rotate.
   for(String key:new ArrayList<>(order)){
    if(attempts==LIMIT)break;
    attempts++;
    order.remove(key);
    if(post.post(key))sent.add(key);
    else order.add(key);
   }
  }
  pending=order.size();
  if(allowed&&pending>0){
   long time=now<retryAfter?retryAfter:now+PAUSE;
   if(time<next){next=time;nextKey=order.iterator().next();}
  }
  if(pending==0)retryAfter=0;
  else if(attempts>0)retryAfter=now+PAUSE;
 }
}
