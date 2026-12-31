package com.timontools.productioncalendar.kz;
import java.net.*;
import java.io.*;
import java.security.cert.Certificate;
import java.util.*;
import javax.net.ssl.HttpsURLConnection;
// Standalone process. Capture the actual request made by Nbk.fetch without real I/O.
public class NetworkTest {
 static List<String> seen=new ArrayList<>();
 static void check(boolean x){if(!x)throw new AssertionError();}
 public static void main(String[] args)throws Exception{
  URL.setURLStreamHandlerFactory(s->s.equals("https")?new URLStreamHandler(){
   protected URLConnection openConnection(URL url){
    return new HttpsURLConnection(url){
     public String getCipherSuite(){return "";}
     public Certificate[] getLocalCertificates(){return null;}
     public Certificate[] getServerCertificates(){return null;}
     public void connect(){}
     public void disconnect(){}
     public boolean usingProxy(){return false;}
     public int getResponseCode(){
      check(!getInstanceFollowRedirects()&&!getDoOutput()&&getRequestMethod().equals("GET"));
      check(getRequestProperties().isEmpty()&&getConnectTimeout()==6000&&getReadTimeout()==7000);
      seen.add(url.toString());return 302;
     }
    };
   }
  }:null);
  for(String k:new String[]{"","2025-12-30","2025-02-29","2025-12-30?extra","https://example.invalid","2025-01-01&pay=100"}){
   try{Nbk.fetch(k);throw new AssertionError();}catch(Exception expected){}
  }
  check(seen.equals(List.of("https://nationalbank.kz/rss/rates_all.xml","https://nationalbank.kz/rss/get_rates.cfm?fdate=30.12.2025")));
  System.out.println("Nbk.fetch HTTPS interception PASS. Only 2 date-only GET routes, no body/custom headers, rejects redirect and 4 invalid inputs.");
 }
}
