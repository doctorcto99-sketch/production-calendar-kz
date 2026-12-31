package com.timontools.productioncalendar.kz;
import java.time.*;
final class Policy {
 static final String APP="com.timontools.productioncalendar.kz";
 static long instant(String id,String when,String zone){
  if(!id.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}")||LocalDate.parse(id).getYear()<1991||
     LocalDate.parse(id).getYear()>2100||!when.matches("[0-9]{4}-[0-9]{2}-[0-9]{2}T[0-9]{2}:[0-9]{2}")||
     !("device".equals(zone)||"Asia/Almaty".equals(zone)))throw new IllegalArgumentException();
  ZoneId z="device".equals(zone)?ZoneId.systemDefault():ZoneId.of(zone);
  LocalDateTime local=LocalDateTime.parse(when);
  if(local.getYear()<1991||local.getYear()>2100||z.getRules().getValidOffsets(local).isEmpty())throw new IllegalArgumentException();
  return local.atZone(z).toInstant().toEpochMilli();
 }
}
