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
  def shot(name,selector):
   p.locator(selector).evaluate("e=>e.scrollIntoView({block:'center'})")
   p.wait_for_timeout(150)
   assert p.evaluate("document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)")
   p.screenshot(path=str(out/(str(w)+'-'+mode+'-cycle-'+name+'.png')))
  def save():
   group('История работы');p.check('#confirmHistory');p.click('#doneSettings')
   assert not p.is_visible('#settingsDialog'),p.text_content('#historyError')
  def jump(id,val):
   if not p.is_visible('#yearSelect'):p.click('#periodToggle')
   p.select_option('#'+id,str(val))
  def backup():
   p.click('#openSettings');group('Резервная копия (локально)')
  p.click('#chooseSchedule');p.click('#shiftBtn')
  orig=state()
  pairs=[(2,2),(14,14),(15,15),(21,21),(22,22),(28,28),(29,29),(30,30),(31,31),(60,30),(90,30),(5,2),(6,1)]
  buttons=p.locator('#cycleOptions [data-rest]')
  assert buttons.count()==len(pairs)
  for i,(a,z) in enumerate(pairs):
   buttons.nth(i).tap()
   assert [p.input_value('#on'),p.input_value('#off')]==[str(a),str(z)]
   assert p.locator('#cycleOptions [aria-pressed=true]').count()==1
  p.click('#customCycle');assert p.evaluate('document.activeElement.id')=='on'
  for bad in ['0','-1','1000000','181','1.5']:
   p.fill('#on',bad);p.click('#applyShift')
   assert p.text_content('#shiftError') and not p.locator('#cyclePreview .mini').count() and state()==orig
  p.fill('#on','45');p.fill('#off','15')
  assert p.get_attribute('#customCycle','aria-pressed')=='true'
  p.click('#swapCycle');assert p.input_value('#on')=='15' and p.input_value('#off')=='45'
  p.click('#swapCycle');shot('45-15','#cycleOptions')
  p.fill('#anchor','2027-12-01');p.fill('#effectiveMonth','2027-12')
  p.fill('#shiftHours','12');p.fill('#shiftPause','30')
  for a in [45,60,90]:
   if a!=45:p.click('[data-cycle="'+str(a)+'"]')
   for phase in ['off','work']:
    p.select_option('#phase',phase);p.click('#applyShift')
    assert p.locator('#cyclePreview .mini').count()==2
    rows=p.locator('#cyclePreview i[data-date]').evaluate_all("els=>els.map(e=>[e.dataset.date,e.classList[0]])")
    assert len(rows)==62
    rest=15 if a==45 else 30
    for i,(d,k) in enumerate(rows):
     assert d==str(datetime.date(2027,12,1)+datetime.timedelta(days=i))
     assert k==('work' if (i-(rest if phase=='off' else 0))%(a+rest)<a else 'off'),(i,k,a,phase)
    if a==90 and phase=='work':shot('preview','#cyclePreview')
  shot('90-30','#cycleOptions')
  group('Зарплата');p.fill('#payRate','1500');save()
  assert state()['schedules'][0]==orig['schedules'][0]
  jump('monthJump',11);assert '90/30' in p.inner_text('#activeSchedule')
  jump('yearSelect',2028);jump('monthJump',1)
  assert p.locator('#grid button.work').count()==28 and 'off' in p.locator('#grid button').last.get_attribute('class')
  assert '322' in p.inner_text('#hoursRow') and '483000' in ''.join(p.text_content('#payOutput').split())
  p.locator('#grid button').nth(3).tap();p.click('#editBlock summary');p.select_option('#category','off');p.click('#saveDay')
  assert p.locator('#grid button.work').count()==27 and 'off' in p.locator('#grid button').last.get_attribute('class')
  shot('february','#grid')
  snap=state();backup()
  with p.expect_download() as dl:p.click('#backupExport')
  data=dl.value.path().read_bytes();p.click('#cancelSettings')
  p.click('#chooseSchedule');p.click('#customCycle');p.fill('#on','45');p.fill('#off','15');p.select_option('#phase','off');p.fill('#effectiveMonth','2028-03');save()
  assert state()['schedules'][:-1]==snap['schedules']
  jump('monthJump',2);assert '45/15' in p.inner_text('#activeSchedule')
  p.click('#chooseSchedule');assert p.get_attribute('#customCycle','aria-pressed')=='true' and p.input_value('#phase')=='off';p.click('#cancelSettings')
  backup();p.set_input_files('#backupFile',{'name':'ninety.json','mimeType':'application/json','buffer':data})
  p.check('#backupConfirm');p.click('#backupImport');p.reload();p.wait_for_selector('#grid button')
  current=state();current.pop('revision');snap.pop('revision');assert current==snap
  jump('yearSelect',2028);jump('monthJump',1);p.click('#chooseSchedule')
  assert p.get_attribute('[data-cycle="90"]','aria-pressed')=='true' and p.input_value('#off')=='30'
  assert not errors,errors
  print(w,mode,'PASS 13 pairs, invalid, swap, phases, year, leap, 322h, 483000, day, future version, restore+reload',flush=True)
  p.close()
