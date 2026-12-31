package com.timontools.productioncalendar.kz;
import android.content.*;
import android.content.pm.PackageInstaller;
public final class InstallResult extends BroadcastReceiver {
 @Override public void onReceive(Context c,Intent i){
  int id=i.getIntExtra(PackageInstaller.EXTRA_SESSION_ID,-1);
  if(id<0||id!=Updates.state(c).getInt("session",-2)||!(Policy.APP+".RESULT").equals(i.getAction()))return;
  int status=i.getIntExtra(PackageInstaller.EXTRA_STATUS,PackageInstaller.STATUS_FAILURE);
  if(status==PackageInstaller.STATUS_SUCCESS)return;
  if(status==PackageInstaller.STATUS_PENDING_USER_ACTION){
   Intent prompt=i.getParcelableExtra(Intent.EXTRA_INTENT);
   try{c.startActivity(prompt.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK));return;}
   catch(Exception e){try{c.getPackageManager().getPackageInstaller().abandonSession(id);}catch(Exception ignored){}}
  }
  Updates.state(c).edit().clear().apply();Updates.msg(c,"Обновление отменено или недоступно");
 }
}
