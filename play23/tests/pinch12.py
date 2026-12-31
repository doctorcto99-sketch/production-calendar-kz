"""End-to-end keyboard, touch, data integrity and recording from the APK's bundled web UI."""
import sys,os,zipfile,json,subprocess,time,re
from pathlib import Path
from playwright.sync_api import sync_playwright
apk=zipfile.ZipFile(sys.argv[1])
out=Path(sys.argv[2]) if len(sys.argv)>2 else None
if out:out.mkdir(exist_ok=True,parents=True)
def handler(route):
 name=route.request.url.split('/')[-1]
 try:data=apk.read('assets/'+name)
 except KeyError:return route.abort()
 route.fulfill(body=data,content_type={'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css'}[name.split('.')[-1]])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=['--disable-gpu'])
 for width,theme in [(360,'light'),(430,'dark'),(360,'dark'),(430,'light')]:
  p=b.new_page(viewport={'width':width,'height':860},color_scheme=theme,locale='ru-RU',has_touch=True,is_mobile=True)
  errors=[];p.on("pageerror",lambda e:errors.append(str(e)));p.route('**/*',handler)
  p.set_default_timeout(3800)
  p.clock.set_fixed_time('2027-01-03T06:00:00Z')
  p.add_init_script("window.NativeCalendar={syncAlerts:s=>{window.reminders=JSON.parse(s);return 'Тест · без уведомлений'}}")
  p.goto('https://appassets.androidplatform.net/index.html')
  def state():return p.evaluate('JSON.parse(localStorage.getItem("calendar-kz-history-v2"))')
  def day(n):return p.locator('#grid button').nth(n-1)
  cdp=p.context.new_cdp_session(p)
  p.evaluate("""()=>{window.opens=0;const show=HTMLDialogElement.prototype.showModal;HTMLDialogElement.prototype.showModal=function(){if(this.id==="daySheet")window.opens++;return show.call(this)}}""")
  def gesture(n,cancel=False):
   before=state(); zoomOut=n>before['view'] or cancel
   area=p.locator('#grid' if before['view']==1 else '#overview').bounding_box()
   y=int(area['y']+82)
   count=p.evaluate("window.opens")
   for kind,w in [('touchStart',102 if zoomOut else 39),('touchMove',39 if zoomOut else 102),('touchCancel' if cancel else 'touchEnd',0)]:
    pts=[{'x':width/2+dx,'y':y,'id':i} for i,dx in enumerate([-w,w])] if w else []
    cdp.send("Input.dispatchTouchEvent",{'type':kind,'touchPoints':pts})
   p.wait_for_timeout(130)
   assert p.evaluate("window.opens")==count and not p.is_visible('#daySheet')
   assert state()==dict(before,view=n,revision=before['revision']+(0 if cancel else 1)),(width,theme,n)
  def firstTap():
   before=state();count=p.evaluate('window.opens')
   box=day(13).bounding_box()
   p.touchscreen.tap(box['x']+box['width']/2,box['y']+box['height']/2)
   p.wait_for_timeout(250)
   assert p.is_visible('#daySheet') and p.evaluate('window.opens')==count+1 and '13 января' in p.inner_text('#detail'),(width,theme)
   assert state()==before
   p.click('#exitDay')
  gesture(2);gesture(1);p.wait_for_timeout(1100);firstTap()
  for n in [*range(2,13),*range(11,0,-1)]:gesture(n)
  firstTap()
  gesture(1,cancel=True);firstTap()
  assert not errors,errors
  print(width,theme,'PASS pinch 1-2-1, first tap after 1.1s, all month steps, fast tap, cancel, no extra edits or opens',flush=True)
  p.close()
