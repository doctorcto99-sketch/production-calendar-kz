package com.timontools.productioncalendar.kz;
import java.util.*;
public final class QueueTest {
 static int checks;
 static void check(boolean ok){checks++;if(!ok)throw new AssertionError(checks);}
 public static void main(String[] args){
  long now=5000000;
  ReminderQueue q=new ReminderQueue();
  List<String> posts=new ArrayList<>();
  ReminderQueue.Post post=k->posts.add(k);
  q.active.put("due",now-10000);q.active.put("edit",now+5000);
  check(!q.accepts(3,2,"due"));check(!q.accepts(3,3,"missing"));
  q.run(now,true,post);
  check(posts.equals(Arrays.asList("due")));check(q.sent.contains("due"));
  check(!q.accepts(3,3,"due"));check(q.next==now+5000);
  q.active.put("other",now+8000);q.run(now+6000,true,post);
  check(posts.equals(Arrays.asList("due","edit")));check(q.next==now+8000);
  q.active.remove("other");check(!q.accepts(4,4,"other"));
  q.run(now+9000,true,post);check(posts.size()==2&&q.nextKey==null);
  q=new ReminderQueue();posts.clear();
  for(int i=0;i<13;i++)q.active.put("batch"+i,now-10);
  q.run(now,true,post);
  check(posts.size()==5&&q.pending==8&&q.sent.size()==5);
  check(q.next==now+60000&&q.accepts(8,8,q.nextKey));
  q.run(now+100,true,post);check(posts.size()==5&&q.pending==8);
  q.run(now+60000,true,post);check(posts.size()==10&&q.pending==3);
  q.run(now+120000,true,post);check(posts.size()==13&&q.pending==0&&q.nextKey==null);
  check(new HashSet<>(posts).size()==13);
  q=new ReminderQueue();posts.clear();q.active.put("denied",now-1);
  q.run(now,false,post);check(posts.isEmpty()&&q.sent.isEmpty()&&q.pending==1);
  q.run(now+1,true,post);check(posts.size()==1&&q.sent.contains("denied"));
  q.active.put("revoked",now+100);q.run(now+2,true,post);
  q.run(now+100,false,post);check(q.pending==1&&!q.sent.contains("revoked"));
  q.run(now+200,true,k->false);check(!q.sent.contains("revoked")&&q.next==now+60200);
  q.run(q.next,true,post);check(posts.size()==2&&q.pending==0);
  q.active.put("past",now-3600001);q.active.put("edge",now-3600000);
  q.run(now,true,post);check(q.expired.contains("past")&&!q.sent.contains("past"));
  check(q.sent.contains("edge")&&posts.size()==3);
  q.run(now,true,post);check(posts.size()==3);
  System.out.println(checks+" deterministic queue checks PASS");
 }
}
