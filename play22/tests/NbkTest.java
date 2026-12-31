package com.timontools.productioncalendar.kz;
import java.time.*;
import java.nio.file.*;
import java.nio.charset.StandardCharsets;
public final class NbkTest {
 static LocalDate today=LocalDate.of(2026,12,31);
 static String xml="<rss><channel><item><title>USD</title><pubDate>31.12.2026</pubDate><description>500.25</description><quant>1</quant></item></channel></rss>";
 static void reject(String raw)throws Exception{
  try{Nbk.parse(raw.getBytes(StandardCharsets.UTF_8),"",today);throw new AssertionError();}catch(Exception expected){}
 }
 public static void main(String[] args)throws Exception{
  if(Nbk.parse(xml.getBytes(StandardCharsets.UTF_8),"",today).quotes.size()!=1)throw new AssertionError();
  for(String invalid:new String[]{"0","-5","NaN","5e9","","4.5.6"})reject(xml.replace("500.25",invalid));
  reject(xml.replace("31.12.2026","01.01.2027"));reject(xml.replace("31.12.2026","31.11.2026"));
  reject(xml.replace("<quant>1","<quant>0"));reject("<!DOCTYPE rss>"+xml);reject(xml.substring(1));reject(" ".repeat(524289));
  for(String path:args){
   Nbk data=Nbk.parse(Files.readAllBytes(Paths.get(path)),path.contains("History")?"2026-12-30":"",today);
   if(!data.quotes.containsKey("USD")||!data.quotes.containsKey("VND"))throw new AssertionError();
   System.out.println(data.date+" quotes="+data.quotes.size()+" VND nominal="+data.quotes.get("VND")[1]);
  }
  System.out.println("NBK parser PASS");
 }
}
