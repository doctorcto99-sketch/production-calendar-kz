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
   p.wait_for_timeout(220)
   assert p.evaluate("document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)")
   if (w,mode) in [(430,'dark'),(360,'light')]:p.screenshot(path=str(out/(mode+'-'+n+'.png')))
  def day(n):p.locator('#grid button').nth(n-1).tap()
  def save():
   group('История работы');p.check('#confirmHistory');p.click('#doneSettings')
   assert not p.is_visible('#settingsDialog'),p.inner_text('#historyError')
  assert 'обучение' not in p.inner_text('body').lower() and 'Ставка не задана' in p.inner_text('#payOutput')
  for phase in ['off','work']:
   p.click('#chooseSchedule');p.click('#shiftBtn');p.click('[data-cycle="22"]')
   p.fill('#anchor','2027-01-01');p.select_option('#phase',phase);p.fill('#shiftHours','12')
   p.click('#applyShift')
   assert p.locator('#cyclePreview .mini').count()==2
   p.locator('#cyclePreview').evaluate("e=>e.scrollIntoView({block:'center'})");shot('preview-'+phase)
   save()
   grid=p.locator('#grid button')
   assert phase in grid.nth(0).get_attribute('class') and phase in grid.nth(21).get_attribute('class')
   assert ('work' if phase=='off' else 'off') in grid.nth(22).get_attribute('class')
  day(5);shot('actions');p.click('#editBlock summary');p.fill('#actual','8');p.click('#saveDay')
  assert state()['worked']=={'2027-01-05':8} and 'work' in grid.nth(5).get_attribute('class')
  before=state()
  day(5);p.click('#rangeBlock summary');p.fill('#rangeEnd','2027-01-08');p.select_option('#rangeType','vacation')
  p.once('dialog',lambda d:d.dismiss());p.click('#applyRange');assert state()==before
  p.once('dialog',lambda d:d.accept());p.click('#applyRange')
  assert len(state()['days'])==4 and state()['worked']==before['worked']
  p.click('#undoRange');assert state()['days']==before['days']
  p.click('#openSettings');group('Зарплата');p.fill('#payRate','1500');save()
  p.click('#openSettings');p.fill('#effectiveMonth','2027-03');group('Зарплата');p.fill('#payRate','2000');save()
  assert [(x['effective'],x['value']['rate']) for x in state()['pays']]==[('2027-01',1500),('2027-03',2000)]
  p.click('#periodToggle');p.select_option('#monthJump','11');p.select_option('#dayJump','31');p.select_option('#scale','-7')
  assert p.locator('#diary .entry').count()==7
  assert p.locator('#diary .entry').evaluate_all("els=>els.map(e=>new Date(+e.dataset.t).toISOString().slice(0,10))")==['2027-12-27','2027-12-28','2027-12-29','2027-12-30','2027-12-31','2028-01-01','2028-01-02']
  p.click('#openSettings');p.click('#feedback summary');p.fill('#reviewText','Локальный отзыв');p.click('#copyReview')
  p.click('#cancelSettings');p.wait_for_timeout(120)
  assert p.input_value('#reviewText')==''
  assert not errors,errors
  print(w,mode,'PASS 22/22 work/rest preview, 8/12, range cancel/apply/undo, March pay effective, ISO week, feedback',flush=True)
  p.close()
