package com.timontools.productioncalendar.kz;
import java.util.*;
public final class FairQueueTest {
 static void check(boolean condition){if(!condition)throw new AssertionError();}
 static ReminderQueue restore(ReminderQueue old){
  ReminderQueue fresh=new ReminderQueue();
  fresh.active.putAll(old.active);fresh.sent.addAll(old.sent);fresh.expired.addAll(old.expired);
  fresh.retryAfter=old.retryAfter;fresh.order.addAll(new ArrayList<>(old.order));
  return fresh;
 }
 public static void main(String[] args){
  long base=10000000;
  ReminderQueue q=new ReminderQueue();
  for(int i=1;i<=6;i++)q.active.put("job"+i,base);
  List<String> attempts=new ArrayList<>();
  ReminderQueue.Post post=k->{attempts.add(k);return k.equals("job6");};
  q.run(base,true,post);
  check(attempts.size()==5&&q.sent.isEmpty()&&q.pending==6&&q.nextKey.equals("job6"));
  q=restore(q);
  q.run(base+59999,true,post);check(attempts.size()==5);
  for(int minute=1;minute<=61;minute++){
   q=restore(q);
   int count=attempts.size();
   q.run(base+minute*60000L,true,post);
   check(attempts.size()-count<=5);
   if(minute==1)check(attempts.get(5).equals("job6")&&q.sent.contains("job6"));
   if(minute==60)check(q.expired.isEmpty()&&q.pending==5);
  }
  check(Collections.frequency(attempts,"job6")==1&&q.expired.size()==5&&q.pending==0);
  check(q.sent.size()==1&&q.nextKey==null&&q.order.isEmpty());
  q=new ReminderQueue();
  for(int i=0;i<50;i++)q.active.put("item"+i,base);
  attempts.clear();
  for(int i=0;i<10;i++){
   q=restore(q);q.run(base+60000L*i,true,post);
   q.active.put("added"+i,base);
  }
  check(attempts.size()==50&&new HashSet<>(attempts).size()==50);
  for(int i=0;i<50;i++)check(attempts.contains("item"+i));
  q.active.remove("item0");q.run(base+600000L,false,post);
  check(!q.order.contains("item0"));
  System.out.println("PASS: sixth posted once at +1 min, restart every minute, exact grace, 50/50 FIFO with new arrivals, cancellation");
 }
}
