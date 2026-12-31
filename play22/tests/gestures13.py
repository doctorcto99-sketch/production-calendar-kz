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
  p.add_init_script("""window.ticks=0;window.steps=[];window.NativeCalendar={scaleTick(){ticks++}};window.addEventListener('calendarstep',e=>steps.push(e.detail))""")
  p.goto('https://appassets.androidplatform.net/index.html')
  cdp=p.context.new_cdp_session(p)
  def state():return p.evaluate("JSON.parse(localStorage.getItem('calendar-kz-history-v2'))")
  def focus():return p.get_attribute('.calendar','data-focus')
  def check():
   assert not p.is_visible('#daySheet') and not errors,errors
   assert p.evaluate('document.body.scrollWidth<=innerWidth+1')
  def shot(name):
   check()
   if (w,mode) in [(360,'light'),(430,'dark')]:
    p.evaluate('scrollTo(0,0)');p.wait_for_timeout(90);p.screenshot(path=str(out/(mode+'-'+name+'.png')))
  def y0():
   p.evaluate('scrollTo(0,0)')
   a=p.locator('#periodToggle').bounding_box()
   return min(int(a['y']+165),p.viewport_size['height']-44)
  def touch(kind,pairs):
   cdp.send('Input.dispatchTouchEvent',{'type':'touch'+kind,'touchPoints':[{'x':x,'y':y,'id':i} for i,(x,y) in enumerate(pairs)]})
  def pinch(seq,cancel=False,extra=False):
   y=y0()
   for i,r in enumerate(seq):
    touch('Move' if i else 'Start',[(w//2-r,y),(w//2+r,y)])
   if extra:touch('Start',[(w//2-r,y),(w//2+r,y),(w//2,y+35)])
   touch('Cancel' if cancel else 'End',[]);check()
  def swipe(sign):
   y=y0();x=w//2
   touch('Start',[(x+sign*74,y)]);touch('Move',[(x-sign*74,y+2)]);touch('End',[]);check()
  p.wait_for_selector('#grid button')
  assert state()['days']=={} and state()['worked']=={} and state()['pays'][0]['value']['rate'] is None
  original=state();shot("01-month")
  p.locator('#grid button').nth(30).tap();p.click('#exitDay')
  anchor=datetime.date(2027,1,31)
  swipe(1);assert focus()=='2027-02-28',focus()
  swipe(1);assert focus()=='2027-03-31'
  swipe(-1);swipe(-1);assert focus()==str(anchor)
  pinch([30,70]);pinch([30,70]);assert state()['view']==-1,state()
  p.evaluate("ticks=0;steps=[]")
  for i,n in enumerate(levels):
   if i:pinch([105,65])
   assert state()['view']==n and focus()==str(anchor),(n,state()['view'],focus())
   if n in (-1,-7,2,6,12):shot("view"+str(n))
   swipe(1);assert focus()==str(shift(anchor,n)),(n,focus())
   swipe(-1);assert focus()==str(anchor),(n,focus())
  for n in reversed(levels[:-1]):
   pinch([30,70]);assert state()['view']==n and focus()==str(anchor)
  assert p.evaluate("steps")==levels[1:]+levels[-2::-1] and p.evaluate("ticks")==26
  pinch([150,28]);assert state()['view']==2 and p.evaluate("steps.slice(-3)")==[-7,1,2]
  pinch([90,58,62,57,61,58]);assert state()['view']==3 and p.evaluate("ticks")==30
  pinch([35,115]);assert state()['view']==1
  pinch([80,65],True);pinch([80,62],extra=True);assert state()['view']==1
  p.set_viewport_size({'width':h,'height':w});p.wait_for_timeout(180);check()
  p.evaluate("document.documentElement.style.fontSize='20px'");check()
  p.evaluate("document.documentElement.style.fontSize=''")
  p.set_viewport_size({'width':w,'height':h});p.wait_for_timeout(200);check()
  p.locator('#grid button').nth(10).tap();assert p.is_visible('#daySheet');p.click('#exitDay')
  p.click('#openSettings');p.get_by_text('Внешний вид',exact=True).click();p.uncheck('#haptics');p.click('#doneSettings')
  old=p.evaluate("ticks");pinch([105,65]);assert p.evaluate("ticks")==old
  p.evaluate('scrollTo(0,0)');y=y0();touch('Start',[(w//2,y)]);touch('Move',[(w//2+6,y-85)]);touch('End',[])
  assert state()['view']==2 and focus()=='2027-01-11'
  if w==360 and mode=='light':
   p.wait_for_timeout(750);snap=state()
   for i in range(100):
    swipe(1 if i%2==0 else -1)
    assert focus()==("2027-03-11" if i%2==0 else "2027-01-11"),(i,focus(),state()["view"])
   assert snap==state() and focus()=='2027-01-11'
  assert state()['days']=={} and state()['worked']=={} and state()['schedules']==original['schedules'] and state()['pays']==original['pays']
  print(w,h,mode,'PASS 14 levels, anchor, swipe both ways, haptic counts, jitter, cancel/third finger, rotation, text, disable, no accidental writes',flush=True)
  p.close()
