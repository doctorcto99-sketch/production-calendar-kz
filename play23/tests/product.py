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
  def layout():
   assert p.evaluate("document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth)"),(width,theme)
  def shot(name):
   layout()
   if out and (width,theme) in [(360,'light'),(430,'dark')]:
    p.wait_for_timeout(190);p.screenshot(path=str(out/(theme+'-'+name+'.png')))
  cdp=p.context.new_cdp_session(p)
  def pinch(start,end):
   box=p.locator('#grid' if state()['view']==1 else '#overview').bounding_box();y=int(box['y']+82)
   for kind,w in [('touchStart',start),('touchMove',end),('touchEnd',0)]:
    pts=[{'x':width/2+dx,'y':y,'id':i} for i,dx in enumerate([-w,w])] if w else []
    cdp.send("Input.dispatchTouchEvent",{'type':kind,'touchPoints':pts})
   p.wait_for_timeout(400);assert not p.is_visible('#daySheet')
  assert state()['schema']==2
  shot('01-month')
  pinch(100,40);assert state()['view']==2,state()['view']
  pinch(40,100);assert state()['view']==1
  for k in [2,3,6,12]:
   p.click('#periodToggle');p.select_option('#scale',str(k));assert p.locator('#overview button').count()==k;layout()
  p.reload();assert p.input_value('#scale')=='12'
  shot('02-year')
  p.locator('#overview button').first.click();assert not p.is_visible('#daySheet');p.locator('#grid .work').first.click()
  assert p.is_visible('#daySheet') and state()['view']==1
  p.click('#editBlock summary');p.select_option('#category','training');p.fill('#planned','11');p.fill('#actual','8')
  p.click('#noteBlock summary');p.fill('#memo','Занятие по охране труда')
  p.click('#reminder summary');p.fill('#when','2027-01-05T08:30');p.select_option('#zone','Asia/Almaty');p.fill('#message','Взять блокнот')
  shot('03-edit');p.click('#saveDay')
  key='2027-01-05'
  assert state()['days'][key]['plan']==11 and state()['worked'][key]==8
  assert p.evaluate("window.reminders.items[0].id")==key
  assert '147' in p.inner_text('#hoursRow') and '144' in p.inner_text('#hoursRow')
  p.reload();assert state()['days'][key]['note'].startswith("Занятие")
  shot('04-training')
  day(6).click();p.click('#editBlock summary');p.select_option('#category','vacation');p.click('#saveDay')
  assert '139' in p.inner_text('#hoursRow')
  p.click('#official');assert '1976' in re.sub(r'\s','',p.inner_text('#normSummary'))
  shot('05-official')
  p.locator("#normRows button").nth(6).click();assert p.locator(".officialGrid span.work").count()==21 and "5 ·" in p.inner_text("#publicDays")
  p.select_option('#normMode','six');assert '1993' in re.sub(r'\s','',p.inner_text('#normSummary'))
  for y in [2020,2021,2022,2023,2024,2025,2026,2027]:
   p.select_option('#normYear',str(y));assert p.locator('#normRows tr').count()==12
  p.click('#personal')
  day(5).click();p.once('dialog',lambda d:d.dismiss());p.click('#revertDay')
  assert state()['worked'][key]==8
  p.once('dialog',lambda d:d.accept());p.click('#revertDay');assert key not in state()['worked'] and not p.evaluate('window.reminders.items')
  orig=state()
  p.click('#openSettings');p.get_by_text('Резервная копия (локально)',exact=True).click()
  for bad in ['{',json.dumps({'format':'calendar-kz-local-v2','history':dict(orig,unknown=1)}),json.dumps({'format':'calendar-kz-local-v2','history':dict(orig,days={key:{'status':'unknown'}})})]:
   p.evaluate('s=>window.acceptLocalBackup(s)',bad)
   assert p.is_disabled('#backupImport') and state()==orig
  good=json.dumps({'format':'calendar-kz-local-v2','history':dict(orig,view=6)})
  p.evaluate('s=>window.acceptLocalBackup(s)',good)
  assert state()==orig
  p.check('#backupConfirm');p.click('#backupImport');assert state()['view']==6
  p.click('#openSettings');p.get_by_text('Резервная копия (локально)',exact=True).click()
  p.once('dialog',lambda d:d.accept());p.click('#rollback')
  assert state()['view']==1 and state()['revision']>orig['revision']
  for broken in ['{',json.dumps(dict(orig,future=True))]:
   p.evaluate('s=>localStorage.setItem("calendar-kz-history-v2",s)',broken);p.reload()
   assert 'заблокирована' in p.inner_text('#warning')
   p.click('#periodToggle');p.select_option('#scale','3');assert p.evaluate('localStorage.getItem("calendar-kz-history-v2")')==broken
  assert not errors,errors
  print(width,theme,'CDP pinch, views, training, note, reminder bridge mock, vacation, official norms, revert, import rollback, malformed startup PASS',flush=True)
  p.close()
