package com.timontools.productioncalendar.kz;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.WindowInsets;
import android.webkit.*;
import android.widget.FrameLayout;
import android.widget.Toast;
import java.io.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.json.JSONObject;

public final class MainActivity extends Activity {
 private static final String HOST="appassets.androidplatform.net", HOME="https://"+HOST+"/index.html";
 private static final int SAVE=2301,OPEN_BACKUP=2302;
 private static final Map<String,String> ASSETS=new HashMap<>();
 private static final Set<String> SOURCES=new HashSet<>(Arrays.asList("https://github.com/doctorcto99-sketch/production-calendar-kz/blob/main/PRIVACY-RU-EN.md","https://github.com/doctorcto99-sketch/production-calendar-kz","https://github.com/doctorcto99-sketch/production-calendar-kz/issues","https://www.gov.kz/org/enbek/documents/details/1119065?lang=ru","https://old.adilet.zan.kz/rus/docs/Z010000267_","https://legalacts.egov.kz/npa/view?id=15955789","https://www.gov.kz/org/turkistan-enbek/press/article/details/250026?lang=ru","https://www.gov.kz/org/enbek/documents/details/673796?lang=ru","https://www.gov.kz/org/enbek/documents/details/756543?lang=ru","https://www.gov.kz/org/enbek/documents/details/1034069?lang=ru","https://www.gov.kz/org/ksrk/press/news/details/1250997?lang=ru","https://www.gov.kz/org/enbek/documents/details/3210?lang=ru","https://adilet.zan.kz/rus/docs/P1900000820","https://www.gov.kz/org/enbek/documents/details/95464?lang=ru","https://adilet.zan.kz/rus/docs/P2000000930","https://www.gov.kz/org/enbek/documents/details/356226?lang=ru","https://www.gov.kz/org/enbek/documents/details/390080?lang=ru","https://www.gov.kz/org/enbek/documents/details/3208?lang=ru"));
 static {ASSETS.put("forecast.mjs","text/javascript");ASSETS.put("bulletins.mjs","text/javascript");ASSETS.put("palette.mjs","text/javascript");ASSETS.put("fx.mjs","text/javascript");ASSETS.put("index.html","text/html");ASSETS.put("style.css","text/css");ASSETS.put("app.mjs","text/javascript");ASSETS.put("calendar.mjs","text/javascript");ASSETS.put("extras.mjs","text/javascript");ASSETS.put("theme.js","text/javascript");}
 private FrameLayout root;
 private volatile boolean night;
 private String selection="system";
 private boolean readNight(){
  return (getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK)
      == android.content.res.Configuration.UI_MODE_NIGHT_YES;
 }
 private boolean resolvedDark(){
  return "dark".equals(selection)||("system".equals(selection)&&night);
 }
 private int hostStyle(){return resolvedDark()?R.style.NightHost:R.style.DayHost;}
 private void paintChrome(){
  boolean dark=resolvedDark();
  // Apply even when only uiMode changed. The activity and its WebView share this context.
  getTheme().applyStyle(hostStyle(),true);
  int bg=dark?0xff101c22:0xffeff5f4;
  android.view.Window window=getWindow();
  window.setBackgroundDrawable(new android.graphics.drawable.ColorDrawable(bg));
  root.setBackgroundColor(bg);
  web.setBackgroundColor(bg);
  window.setStatusBarColor(bg);
  window.setNavigationBarColor(bg);
  if(Build.VERSION.SDK_INT>=30){
   android.view.WindowInsetsController controller=window.getInsetsController();
   int flags=android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS |
             android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
   if(controller!=null)controller.setSystemBarsAppearance(dark?0:flags,flags);
  }else{
   android.view.View v=window.getDecorView();
   int flags=android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR|android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
   v.setSystemUiVisibility((v.getSystemUiVisibility()&~flags)|(dark?0:flags));
  }
 }
 private void refreshNight(){
  night=readNight();
  if(web==null)return;
  paintChrome();
  if(HOME.equals(web.getUrl()))web.evaluateJavascript("window.dispatchEvent(new Event('androidtheme'))",null);
 }
 @Override public void onConfigurationChanged(android.content.res.Configuration config){
  super.onConfigurationChanged(config);
  refreshNight();
 }
 @Override protected void onResume(){super.onResume();refreshNight();refreshAlerts();}
 private WebView web;
 private final java.util.concurrent.atomic.AtomicBoolean loadingRates=new java.util.concurrent.atomic.AtomicBoolean();
 private String pendingICS;
 private String pendingStatus="icsNote";
 private boolean busy;
 private static WebResourceResponse denied(){return new WebResourceResponse("text/plain","UTF-8",403,"Forbidden",Collections.singletonMap("Cache-Control","no-store"),new ByteArrayInputStream(new byte[0]));}
 private static boolean local(Uri u){return u!=null&&"https".equals(u.getScheme())&&HOST.equals(u.getHost())&&u.getPort()==-1&&u.getUserInfo()==null&&u.getQuery()==null&&u.getFragment()==null;}
 @Override public void onCreate(Bundle state){
  night=readNight();
  selection=getSharedPreferences("appearance",MODE_PRIVATE).getString("mode","system");
  setTheme(hostStyle());
  super.onCreate(state);
  if(Build.VERSION.SDK_INT>=33) Back33.register(this);
  root=new FrameLayout(this);
  web=new WebView(this);
  paintChrome();
  root.addView(web,new FrameLayout.LayoutParams(-1,-1));setContentView(root);paintChrome();
  if(Build.VERSION.SDK_INT>=30){root.setOnApplyWindowInsetsListener((v,insets)->{android.graphics.Insets i=insets.getInsets(WindowInsets.Type.systemBars()|WindowInsets.Type.displayCutout()|WindowInsets.Type.ime());v.setPadding(i.left,i.top,i.right,i.bottom);return insets;});root.requestApplyInsets();}
  WebSettings s=web.getSettings();
  if(Build.VERSION.SDK_INT>=33)s.setAlgorithmicDarkeningAllowed(false);
  s.setJavaScriptEnabled(true);s.setDomStorageEnabled(true);s.setAllowFileAccess(false);s.setAllowContentAccess(false);s.setAllowFileAccessFromFileURLs(false);s.setAllowUniversalAccessFromFileURLs(false);s.setJavaScriptCanOpenWindowsAutomatically(false);s.setSupportMultipleWindows(false);s.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
  WebView.setWebContentsDebuggingEnabled(false);web.addJavascriptInterface(new Bridge(),"NativeCalendar");
  web.setWebChromeClient(new WebChromeClient());
  web.setWebViewClient(new WebViewClient(){
   @Override public WebResourceResponse shouldInterceptRequest(WebView view,WebResourceRequest request){
    Uri u=request.getUrl();if(!local(u)||!"GET".equals(request.getMethod()))return denied();String p=u.getEncodedPath();if(p==null||p.length()<2)return denied();String n=p.substring(1),mime=ASSETS.get(n);if(mime==null)return denied();
    try{return new WebResourceResponse(mime,mime.equals("image/png")?null:"UTF-8",200,"OK",Collections.singletonMap("Cache-Control","no-store"),getAssets().open(n));}catch(IOException e){return denied();}
   }
   @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
    Uri u=request.getUrl();if(request.isForMainFrame()&&HOME.equals(u.toString()))return false;
    if(request.isForMainFrame()&&request.hasGesture()&&SOURCES.contains(u.toString())){
     new AlertDialog.Builder(MainActivity.this).setTitle("Открыть ссылку?").setMessage("Откроется внешний браузер. Календарь остаётся локальным.").setNegativeButton("Отмена",null).setPositiveButton("Открыть",(d,w)->{try{startActivity(new Intent(Intent.ACTION_VIEW,u));}catch(Exception e){Toast.makeText(MainActivity.this,"Нет браузера",Toast.LENGTH_SHORT).show();}}).show();
    }return true;
   }
  });web.loadUrl(HOME);
 }

 private void refreshAlerts(){if(web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('refreshalerts'))",null);}
 @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] result){
  super.onRequestPermissionsResult(code,permissions,result);refreshAlerts();
 }
 public final class Bridge {
  @JavascriptInterface public boolean loadRates(String date){
   if(date==null||date.length()>10||!loadingRates.compareAndSet(false,true))return false;
   new Thread(()->{
    String result="null";
    try{
     Nbk rates=Nbk.fetch(date);
     JSONObject data=new JSONObject(),quotes=new JSONObject();
     for(Map.Entry<String,String[]> e:rates.quotes.entrySet()){
      String[] values=e.getValue();
      quotes.put(e.getKey(),new org.json.JSONArray().put(values[0]).put(values[1]));
     }
     result=data.put("date",rates.date.toString()).put("quotes",quotes).toString();
    }catch(Exception failure){/* Retain the previous validated cache. */}
    final String payload=result;
    runOnUiThread(()->{
     loadingRates.set(false);
     if(web!=null&&HOME.equals(web.getUrl()))web.evaluateJavascript("window.receiveRates("+payload+")",null);
    });
   }).start();
   return true;
  }
  @JavascriptInterface public void scaleTick(){
   runOnUiThread(()->{
    if(web==null||!HOME.equals(web.getUrl())||!web.isShown()||!web.isHapticFeedbackEnabled()
       ||!android.animation.ValueAnimator.areAnimatorsEnabled())return;
    // No ignore flags. Android applies the user's touch feedback policy.
    web.performHapticFeedback(android.view.HapticFeedbackConstants.CLOCK_TICK);
   });
  }
  @JavascriptInterface public String syncAlerts(String data){return Alerts.sync(getApplicationContext(),data);}
  @JavascriptInterface public void allowAlerts(){runOnUiThread(()->{
   if(Build.VERSION.SDK_INT>=33&&checkSelfPermission("android.permission.POST_NOTIFICATIONS")!=0)
    requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"},341);
   else startActivity(new Intent("android.settings.APP_NOTIFICATION_SETTINGS").putExtra("android.provider.extra.APP_PACKAGE",getPackageName()));
  });}
 
  @JavascriptInterface public boolean isNight(){return night;}
  @JavascriptInterface public void syncMode(final String mode,final boolean persist){
   if(!("light".equals(mode)||"dark".equals(mode)||"system".equals(mode)))return;
   runOnUiThread(()->{
    if(web==null||isFinishing())return;
    if(!selection.equals(mode)){
     selection=mode;
     paintChrome();
    }
    // Only mirror a committed choice, never a preview from the open editor.
    if(persist){
     android.content.SharedPreferences prefs=getSharedPreferences("appearance",MODE_PRIVATE);
     if(!mode.equals(prefs.getString("mode","system")))prefs.edit().putString("mode",mode).apply();
    }
   });
  }
  @JavascriptInterface public void exportICS(String name,String data){
   if(name==null||data==null||!name.matches("calendar-kz-\\d{4}-\\d{2}-\\d{2}-\\d{4}-\\d{2}-\\d{2}\\.ics")||data.getBytes(StandardCharsets.UTF_8).length>512000||!data.startsWith("BEGIN:VCALENDAR\r\n")||!data.endsWith("END:VCALENDAR\r\n")){runOnUiThread(()->status("Некорректный файл."));return;}
   requestSave(name,data,"text/calendar","icsNote");
  }
  @JavascriptInterface public void exportBackup(String name,String data){
   if(name==null||data==null||!name.matches("calendar-kz-backup-\\d{4}-\\d{2}-\\d{2}\\.json")||data.getBytes(StandardCharsets.UTF_8).length>1048576){runOnUiThread(()->statusFor("backupStatus","Некорректная резервная копия."));return;} requestSave(name,data,"application/json","backupStatus");
  }
  @JavascriptInterface public void importBackup(){runOnUiThread(()->{if(busy||web==null||!HOME.equals(web.getUrl()))return;busy=true;try{Intent in=new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json");startActivityForResult(in,OPEN_BACKUP);}catch(Exception e){busy=false;statusFor("backupStatus","Системный выбор JSON недоступен.");}});}
 }
 private void requestSave(String name,String data,String mime,String target){runOnUiThread(()->{if(busy){statusFor(target,"Сначала закончи предыдущую операцию.");return;}if(web==null||!HOME.equals(web.getUrl()))return;pendingICS=data;pendingStatus=target;busy=true;try{Intent in=new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType(mime).putExtra(Intent.EXTRA_TITLE,name);startActivityForResult(in,SAVE);}catch(Exception e){busy=false;pendingICS=null;statusFor(target,"Системный выбор файла недоступен.");}});}
 @Override protected void onActivityResult(int req,int result,Intent data){super.onActivityResult(req,result,data);
  if(req==OPEN_BACKUP){busy=false;if(result!=RESULT_OK||data==null||data.getData()==null){statusFor("backupStatus","Импорт отменён.");return;}final Uri uri=data.getData();if(!"content".equals(uri.getScheme())){statusFor("backupStatus","Неподдерживаемый файл.");return;}
   new Thread(()->{try(InputStream in=getContentResolver().openInputStream(uri);ByteArrayOutputStream out=new ByteArrayOutputStream()){if(in==null)throw new IOException("no stream");byte[] buf=new byte[8192];int n;while((n=in.read(buf))!=-1){if(out.size()+n>1048576)throw new IOException("too large");out.write(buf,0,n);}final String val=new String(out.toByteArray(),StandardCharsets.UTF_8);runOnUiThread(()->{if(web!=null&&!isFinishing()&&HOME.equals(web.getUrl()))web.evaluateJavascript("window.acceptLocalBackup("+JSONObject.quote(val)+")",null);});}catch(Exception e){runOnUiThread(()->statusFor("backupStatus","Не удалось прочитать JSON (до 1 МБ)."));}},"backup-import").start();return;}
  if(req!=SAVE)return;final String content=pendingICS,target=pendingStatus;pendingICS=null;busy=false;if(result!=RESULT_OK||data==null||data.getData()==null||content==null){statusFor(target,"Экспорт отменён. Данные не переданы.");return;}Uri uri=data.getData();if(!"content".equals(uri.getScheme())){statusFor(target,"Неподдерживаемый тип места сохранения.");return;}
  new Thread(()->{try(OutputStream out=getContentResolver().openOutputStream(uri,"w")){if(out==null)throw new IOException("no stream");out.write(content.getBytes(StandardCharsets.UTF_8));out.flush();runOnUiThread(()->statusFor(target,"Файл сохранён локально."));}catch(Exception e){runOnUiThread(()->statusFor(target,"Не удалось сохранить файл."));}},"calendar-export").start();
 }
 private void status(String s){statusFor("icsNote",s);}
 private void statusFor(String target,String s){if(web!=null&&!isFinishing()&&HOME.equals(web.getUrl())&&("icsNote".equals(target)||"backupStatus".equals(target)))web.evaluateJavascript("document.getElementById("+JSONObject.quote(target)+").textContent="+JSONObject.quote(s),null);}
 private static final class Back33 {
  static void register(MainActivity activity){
   activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,activity::handleBack);
  }
 }
 @Override public void onBackPressed(){handleBack();}
 private void handleBack(){if(web==null){finish();return;}web.evaluateJavascript("(function(){if(window.closeCalendarGuide&&window.closeCalendarGuide())return true;var d=document.querySelector('dialog[open]');if(d&&d.open){d.close();return true;}return false;})()",value->{if("true".equals(value))return;if(web!=null&&web.canGoBack())web.goBack();else finish();});}
 @Override protected void onDestroy(){if(web!=null){web.removeJavascriptInterface("NativeCalendar");web.stopLoading();web.destroy();web=null;}pendingICS=null;super.onDestroy();}
}
