"""Play source assets in a test zip. No device or installation."""
from playwright.sync_api import sync_playwright
import os,sys,zipfile,datetime,calendar
from pathlib import Path
apk=zipfile.ZipFile(sys.argv[1]);out=Path(sys.argv[2]);out.mkdir(exist_ok=True)
levels=[-1,-7,*range(1,13)]
def handler(route):
 name=route.request.url.split('/')[-1]
 try:data=apk.read('assets/'+name)
 except KeyError:return route.abort()
 route.fulfill(body=data,content_type={'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css'}[name.split('.')[-1]])
def shift(d,n):
 if n<0:return d+datetime.timedelta(days=-n)
 y,m=divmod(d.year*12+d.month-1+n,12)
 return datetime.date(y,m+1,min(d.day,calendar.monthrange(y,m+1)[1]))
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=['--disable-gpu'])
 for w,h,mode in [(360,640,'light'),(430,932,'dark'),(360,640,'dark'),(430,932,'light')]:
  p=b.new_page(viewport={'width':w,'height':h},is_mobile=True,has_touch=True,color_scheme=mode,locale='ru-RU')
  p.set_default_timeout(4000);p.route('**/*',handler);errors=[]
  p.on('pageerror',lambda e:errors.append(str(e)))
  p.clock.set_fixed_time('2027-01-03T05:00:00Z')
  requests=[]
  p.on("request",lambda r:requests.append(r.url))
  p.add_init_script("""window.checks=0;window.NativeCalendar={publicRepo:()=>true,checkUpdate:(...args)=>{if(args.length)throw new Error('arguments');checks++}}""")
  p.goto('https://appassets.androidplatform.net/index.html')
  url='https://github.com/doctorcto99-sketch/production-calendar-kz'
  p.click('#openSettings');p.click('#feedback summary')
  p.fill('#reviewText','Тестовый текст')
  assert p.get_attribute('#issueLink','href')==url+'/issues'
  p.evaluate("""window.testLink='';document.addEventListener('click',e=>{if(e.target.closest('a')){e.preventDefault();window.testLink=e.target.href}})""")
  p.tap('#issueLink');assert p.evaluate('window.testLink')==url+'/issues'
  p.click('#about summary');assert p.get_attribute('#repoInfo a','href')==url
  assert not p.locator('#checkUpdate').count() and not p.locator('a[href*="boosty"]').count()
  assert 'Обновления через Google Play' in p.inner_text('#about')
  assert '1.2.2 · сборка 17' in p.inner_text('#about')
  p.click('#privacy summary');assert 'nationalbank.kz' in p.inner_text('#privacy')
  p.locator('#about').evaluate("e=>e.scrollIntoView({block:'center'})")
  p.screenshot(path=str(out/(str(w)+'-'+mode+'-play.png')))
  p.click('#cancelSettings');p.wait_for_timeout(250)
  assert p.evaluate('window.checks')==0 and not errors,errors
  assert all(r.startswith('https://appassets.androidplatform.net/') for r in requests)
  print(w,mode,'PASS publicRepo mock, exact Issues URL without text, no updater or donation, Play label + privacy, no external WebView requests',flush=True)
  p.close()
