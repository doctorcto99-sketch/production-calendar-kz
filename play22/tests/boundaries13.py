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
  p.locator('#grid button').nth(30).tap();p.click('#exitDay')
  swipe(1);assert focus()=='2027-02-28';swipe(-1);assert focus()=='2027-01-31'
  p.locator('#periodToggle').tap();p.select_option('#monthJump','11');p.select_option('#scale','5')
  assert focus()=='2027-12-31'
  swipe(1);assert focus()=='2028-05-31'
  swipe(-1);assert focus()=='2027-12-31'
  p.locator('#periodToggle').tap();p.select_option('#scale','12')
  old=p.evaluate('ticks');pinch([150,25]);assert p.evaluate('ticks')==old
  p.emulate_media(reduced_motion='reduce')
  pinch([30,70]);assert p.evaluate('ticks')==old and state()['view']==11
  p.emulate_media(reduced_motion='no-preference')
  p.locator('#periodToggle').tap();p.select_option('#scale','1')
  old=p.evaluate('ticks')
  # CDP only accepts an empty touchEnd list. Use browser TouchEvents for
  # the partial end and release of the remaining finger, then a native CDP tap.
  p.evaluate("""()=>{
   const el=document.querySelector('#grid button');
   const fire=(type,xs)=>el.dispatchEvent(new TouchEvent(type,{touches:xs.map((x,id)=>new Touch({identifier:id,target:el,clientX:x,clientY:340})),bubbles:true,cancelable:true}));
   window.releaseLast=()=>fire('touchend',[]);
   fire('touchstart',[60,290]);fire('touchmove',[110,240]);fire('touchend',[110]);
   fire('touchmove',[270]);el.dispatchEvent(new MouseEvent('click',{detail:1,bubbles:true,cancelable:true}));
  }""")
  assert not p.is_visible('#daySheet') and state()['view']==1 and focus()=='2027-12-31'
  p.evaluate("releaseLast()");assert state()['view']==2 and focus()=='2027-12-31' and p.evaluate('ticks')==old+1
  assert not p.is_visible('#daySheet')
  pinch([30,70]);assert state()['view']==1
  p.locator('#grid button').nth(1).tap();assert p.is_visible('#daySheet')
  assert not errors,errors
  print(w,mode,'PASS Jan31-Feb28-Jan31, five months across year, end stop, reduced motion, partial TouchEvent release + CDP tap',flush=True)
  p.close()
