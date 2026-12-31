# Run the actual Java navigation method unchanged with minimal JVM Android doubles.
import pathlib,subprocess,tempfile
s=next(pathlib.Path('src').rglob('MainActivity.java')).read_text()
constants='\n'.join(x for x in s.splitlines() if 'String HOST=' in x or 'Set<String> SOURCES=' in x)
method=s[s.index('@Override public boolean shouldOverrideUrlLoading'):s.index('  });web.loadUrl(HOME);')]
code='''
import java.util.*;
class MainActivity {
'''+constants+'''
 record Uri(String text){public String toString(){return text;}}
 record WebResourceRequest(Uri getUrl,boolean isForMainFrame,boolean hasGesture){}
 class WebView{}
 abstract class Client{abstract boolean shouldOverrideUrlLoading(WebView v,WebResourceRequest r);}
 Client client=new Client(){
'''+method+'''
 };
 interface Click{void run(Object d,int w);}
 record Intent(String action,Uri uri){static final String ACTION_VIEW="android.intent.action.VIEW";}
 static Intent opened; static int shown,calls;static Click yes,no;
 void startActivity(Intent i){opened=i;calls++;}
 static class Toast{void show(){} static int LENGTH_SHORT;static Toast makeText(Object a,String b,int c){throw new AssertionError();}}
 static class AlertDialog{static class Builder{
 Builder(Object a){} Builder setTitle(String t){return this;} Builder setMessage(String t){return this;}
 Builder setNegativeButton(String t,Click c){assert t.equals("Отмена");no=c;return this;}
 Builder setPositiveButton(String t,Click c){assert t.equals("Открыть");yes=c;return this;}
 void show(){shown++;}
 }}
 boolean request(String url,boolean main,boolean gesture){return client.shouldOverrideUrlLoading(null,new WebResourceRequest(new Uri(url),main,gesture));}
 public static void main(String[] args){
 var a=new MainActivity();
 String u="https://github.com/doctorcto99-sketch/production-calendar-kz/blob/main/PRIVACY-RU-EN.md";
 assert !a.request(HOME,true,false);
 assert a.request(u,true,false);assert a.request(u,false,true);assert a.request(u,false,false);
 for(String bad:List.of(u+"?a",u+"#x",u+"/",u.replace("https:","http:"),u.replace("github.com","github.com.example.org"),u.replace("github.com","github.com@evil.example"),u.replace("main/","dev/"),u.replace("PRIVACY","OTHER"),"https://example.org/","javascript:alert(1)"))assert a.request(bad,true,true);
 assert shown==0&&calls==0;
 assert a.request(u,true,true);assert shown==1&&calls==0&&no==null&&yes!=null;
 if(no!=null)no.run(null,0);assert calls==0;
 assert a.request(u,true,true);assert shown==2&&calls==0;
 yes.run(null,0);assert calls==1&&opened.action.equals(Intent.ACTION_VIEW)&&opened.uri.toString().equals(u);
 System.out.println("PASS actual Java handler / JVM doubles: local home, 3 gesture/frame rejects, 10 URL rejects, cancel, confirm, exact ACTION_VIEW once");
 }
}
'''
with tempfile.TemporaryDirectory() as d:
 f=pathlib.Path(d)/'MainActivity.java'
 f.write_text(code)
 subprocess.run(['java','-ea',str(f)],check=True)
