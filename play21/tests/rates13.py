"""Interactions on APK assets. The bridge records calls, never physical vibration."""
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
  p.add_init_script("""window.calls=[];window.NativeCalendar={loadRates(...args){calls.push(args);return true}}""")
  p.goto("https://appassets.androidplatform.net/index.html")
  def group(s):p.locator('#settingsDialog').get_by_text(s,exact=True).first.click()
  def raw():return p.evaluate('localStorage.getItem("calendar-kz-history-v2")')
  def pay():return ''.join(p.inner_text('#payOutput').split())
  p.click('#openSettings');group('Зарплата');p.fill('#payRate','1500')
  group('История работы');p.check('#confirmHistory');p.click('#doneSettings')
  assert '216000' in pay(),pay()
  base=raw()
  p.select_option('#currency','USD');assert 'Нет курса' in p.inner_text('#fxQuick') and '216000' in pay()
  p.click('#fxQuick');p.click('#fxRefresh')
  assert p.evaluate('calls')==[['']]
  p.evaluate('receiveRates({date:"2026-12-31",quotes:{USD:["500","1"],RUB:["55","10"],VND:["20","1000"]}})')
  assert 'устарел' in p.inner_text('#fxStatus')
  p.click('#cancelSettings');assert '432,00USD' in pay(),pay()
  p.click('#payOutput summary');assert '3,00USD' in pay() and '24,00USD' in pay(),pay()
  p.select_option('#currency','VND');assert '10800000,00VND' in pay(),pay()
  p.reload();assert 'кэш' in p.inner_text('#fxQuick') and '10800000,00VND' in pay()
  p.click('#fxQuick');p.click('#fxRefresh');p.evaluate('receiveRates(null)')
  assert 'Кэш сохранён' in p.inner_text('#fxStatus')
  p.evaluate("()=>{window.savedTimeout=window.setTimeout;window.setTimeout=(fn,ms,...args)=>window.savedTimeout(fn,ms===27000?10:ms,...args)}")
  p.click('#fxRefresh');p.wait_for_timeout(150)
  assert p.is_enabled('#fxRefresh') and 'Кэш сохранён' in p.inner_text('#fxStatus') and '10800000,00VND' in pay()
  p.evaluate("()=>{window.setTimeout=window.savedTimeout}")
  p.select_option('#fxCurrency','USD');p.select_option('#fxMode','past');p.fill('#fxDate','2026-12-30');p.click('#fxRefresh')
  assert p.evaluate('calls')[-1]==['2026-12-30']
  p.evaluate('receiveRates({date:"2026-12-30",quotes:{USD:["450","1"]}})')
  p.click('#cancelSettings');assert '480,00USD' in pay()
  p.click('#fxQuick');p.select_option('#fxMode','manual');p.fill('#fxManual','400');p.click('#fxApply');p.click('#cancelSettings')
  assert 'Вручную' in p.inner_text('#fxQuick') and '540,00USD' in pay()
  p.select_option('#currency','KZT');assert '216000' in pay() and raw()==base
  assert not errors,errors
  print(w,mode,'FX no-rate, USD VND monthly/hour/day, cache reload, timeout, failure, historical/manual, only date sent, identical history PASS',flush=True)
  p.close()
