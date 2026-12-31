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
  p.goto('https://appassets.androidplatform.net/index.html')
  def group(s):p.locator('#settingsDialog').get_by_text(s,exact=True).first.click()
  def state():return p.evaluate('JSON.parse(localStorage.getItem("calendar-kz-history-v2"))')
  def shot(n):
   p.wait_for_timeout(100)
   assert p.evaluate("document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)")
   p.screenshot(path=str(out/(str(w)+'-'+mode+'-guide-'+n+'.png')))
  def visible():return p.is_visible('#guide')
  def fresh():
   p.evaluate("localStorage.clear()");p.reload();p.wait_for_selector('#grid button')
   assert visible()
  def raw():return p.evaluate("localStorage.getItem('calendar-kz-history-v2')")
  def replay():
   p.click('#guideGroup summary');p.wait_for_selector('#guide')
  p.emulate_media(reduced_motion='reduce')
  assert visible() and p.is_visible('#grid') and not p.is_visible('dialog')
  original=raw();shot('first')
  p.tap('#skipGuide');assert not visible() and raw()==original
  p.locator('#grid button').nth(2).tap();assert p.is_visible('#daySheet')
  p.click('#exitDay');assert raw()==original
  p.reload();assert not visible()
  p.click('#openSettings');replay();shot('replay')
  p.keyboard.press('Escape');assert not visible() and p.is_visible('#settingsDialog')
  replay();p.click('#nextGuide');p.click('#prevGuide');assert '1 из 4' in p.inner_text('#guideTitle')
  assert p.evaluate('window.closeCalendarGuide()') and not visible() and p.is_visible('#settingsDialog')
  p.click('#cancelSettings');assert original==raw()
  fresh();before=raw()
  for i in range(4):
   assert str(i+1)+' из 4' in p.inner_text('#guideTitle')
   assert p.is_visible('#skipGuide') and p.get_attribute('#guide','aria-label')
   if i>0:shot(str(i+1))
   p.locator('#nextGuide').press('Enter')
  assert not visible() and raw()==before
  assert p.evaluate("localStorage.getItem('calendar-kz-guide')")=='done'
  p.reload();assert not visible()
  p.evaluate("localStorage.removeItem('calendar-kz-guide')");p.reload()
  assert raw()==before and not visible()
  fresh();p.locator('#grid button').nth(4).tap();assert p.is_visible('#daySheet') and not visible()
  p.click('#exitDay')
  cdp=p.context.new_cdp_session(p)
  def touch(kind,coords):
   cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(coords)]})
  p.evaluate("scrollTo(0,0)")
  for i,r in enumerate([100,80,62]):
   touch('Start' if i==0 else 'Move',[(w//2-r,360),(w//2+r,360)])
  touch('End',[])
  assert state()['view']>1 and not state()['days'] and not state()['worked'] and not p.is_visible('#daySheet')
  assert not errors,errors
  print(w,mode,'PASS first/skip, 4 steps/keyboard, replay/close/Escape/Back JS, upgrade, unchanged history, tap + pinch',flush=True)
  p.close()
