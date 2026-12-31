package com.timontools.productioncalendar.kz;

import java.io.*;
import java.math.BigDecimal;
import java.net.URL;
import java.nio.ByteBuffer;
import java.nio.charset.StandardCharsets;
import java.time.*;
import java.time.format.*;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;
import javax.xml.parsers.SAXParserFactory;
import org.xml.sax.*;
import org.xml.sax.helpers.DefaultHandler;

final class Nbk {
 static final int LIMIT=524288;
 static final DateTimeFormatter DMY=DateTimeFormatter.ofPattern("dd.MM.uuuu",Locale.ROOT).withResolverStyle(ResolverStyle.STRICT);
 static final ZoneId ZONE=ZoneId.of("Asia/Almaty");
 final Map<String,String[]> quotes=new TreeMap<>();
 LocalDate date;
 static LocalDate requested(String key,LocalDate today){
  if(key.isEmpty())return null;
  LocalDate d=LocalDate.parse(key);
  if(d.isAfter(today)||d.getYear()<1991)throw new IllegalArgumentException();
  return d;
 }
 static Nbk parse(byte[] data,String key,LocalDate today)throws Exception{
  if(data.length>LIMIT)throw new IOException();
  String xml=StandardCharsets.UTF_8.newDecoder().decode(ByteBuffer.wrap(data)).toString();
  // Reject all declarations including DTD and entities before parsing decoded UTF-8.
  if(xml.contains("<!")||xml.indexOf(0)>=0)throw new IOException();
  LocalDate wanted=requested(key,today);
  Nbk table=new Nbk();
  SAXParserFactory factory=SAXParserFactory.newInstance();
  factory.setValidating(false);factory.setNamespaceAware(false);
  DefaultHandler handler=new DefaultHandler(){
   int depth;Map<String,String> row;StringBuilder text=new StringBuilder();
   public InputSource resolveEntity(String p,String s)throws SAXException{throw new SAXException();}
   public void startElement(String ns,String local,String name,Attributes attrs)throws SAXException{
    if(++depth>5||depth==1&&!name.equals(wanted==null?"rss":"rates"))throw new SAXException();
    if(name.equals("item")){
     if(row!=null||depth!=(wanted==null?3:2))throw new SAXException();
     row=new HashMap<>();
    }
    text.setLength(0);
   }
   public void characters(char[] c,int start,int n){text.append(c,start,n);}
   public void endElement(String ns,String local,String name)throws SAXException{
    String value=text.toString().trim();
    if(name.equals("date")&&depth==2&&wanted!=null){
     if(table.date!=null)throw new SAXException();
     table.date=LocalDate.parse(value,DMY);
    }else if(name.equals("item")){
     String code=row.get("title"),price=row.get("description"),nom=row.get("quant");
     LocalDate day=wanted==null?LocalDate.parse(row.get("pubDate"),DMY):table.date;
     if(day==null||day.isAfter(today)||day.getYear()<1991||table.date!=null&&!day.equals(table.date)
       ||!code.matches("[A-Z]{3}")||code.equals("KZT")||!price.matches("[0-9]{1,9}(\\.[0-9]{1,8})?")
       ||new BigDecimal(price).signum()<=0||!nom.matches("10{0,4}")||table.quotes.containsKey(code)||table.quotes.size()>=250)throw new SAXException();
     table.date=day;table.quotes.put(code,new String[]{price,nom});row=null;
    }else if(row!=null&&row.put(name,value)!=null)throw new SAXException();
    --depth;
   }
  };
  factory.newSAXParser().parse(new InputSource(new StringReader(xml)),handler);
  if(table.date==null||wanted!=null&&!wanted.equals(table.date)||table.quotes.isEmpty())throw new IOException();
  return table;
 }
 static Nbk fetch(String key)throws Exception{
  LocalDate today=LocalDate.now(ZONE),date=requested(key,today);
  URL target=new URL("https://nationalbank.kz/rss/"+(date==null?"rates_all.xml":"get_rates.cfm?fdate="+DMY.format(date)));
  HttpsURLConnection h=(HttpsURLConnection)target.openConnection();
  try{
   h.setInstanceFollowRedirects(false);h.setUseCaches(false);h.setConnectTimeout(6000);h.setReadTimeout(7000);
   long start=System.nanoTime();
   if(h.getResponseCode()!=200||h.getContentLengthLong()>LIMIT)throw new IOException();
   ByteArrayOutputStream out=new ByteArrayOutputStream();
   try(InputStream in=h.getInputStream()){
    byte[] buf=new byte[8192];int n;
    while((n=in.read(buf))!=-1){
     if(out.size()+n>LIMIT||System.nanoTime()-start>16000000000L)throw new IOException();
     out.write(buf,0,n);
    }
   }
   return parse(out.toByteArray(),key,today);
  }finally{h.disconnect();}
 }
}
