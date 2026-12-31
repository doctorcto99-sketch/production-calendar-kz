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
   assert p.evaluate("document.body.scrollWidth<=innerWidth && [...document.querySelectorAll('dialog[open]')].every(d=>d.scrollWidth<=d.clientWidth+1)")
   p.screenshot(path=str(out/(str(w)+'-'+mode+'-'+n+'.png')))
  def save():
   group('История работы');p.check('#confirmHistory');p.click('#doneSettings')
   assert not p.is_visible('#settingsDialog'),p.text_content('#historyError')
  def day(n):
   p.locator('#grid button').nth(n-1).tap();p.click('#editBlock summary')
  def text(id):return ''.join(p.text_content('#'+id).split())
  def backup():
   p.click('#openSettings');group('Резервная копия (локально)')
  p.click('#chooseSchedule');p.click('#shiftBtn');p.click('[data-cycle="22"]')
  p.fill('#anchor','2027-01-01');p.select_option('#phase','work');p.fill('#shiftHours','12')
  p.fill('#shiftPause','720');p.click('#applyShift');assert 'короче' in text('shiftError')
  p.fill('#shiftPause','30');assert '11,5' in text('paidPreview')
  p.click('#applyShift')
  group('Зарплата');p.fill('#payRate','1500');p.click('#periodSettings summary')
  p.fill('#periodDay','14');p.fill('#ownNorm','240');p.fill('#extraPercent','50')
  shot('period-settings');save()
  print(w,mode,text('payOutput'),text('periodBody'),flush=True)
  assert '253ч' in text('hoursRow') and '389250' in text('payOutput')
  assert '13ч' in text('periodBody') and '9750' in text('payOutput')
  assert '14.01.2027' in text('periodTitle') and '13.02.2027' in text('periodTitle')
  assert '103,5ч' in text('periodBody') and '155250' in text('periodBody')
  day(14);p.fill('#dayPause','60');assert '11ч' in text('dayPaid')
  p.fill('#actual','8');assert '8ч' in text('dayPaid');shot('paid-day');p.click('#saveDay')
  assert '249,5ч' in text('payMonth') and '100ч' in text('periodBody') and '150000' in text('periodBody')
  assert '381375' in text('payOutput'),text('payOutput')
  p.reload();assert '381375' in text('payOutput')
  day(15);p.fill('#dayPause','720');p.click('#saveDay');assert p.is_visible('#daySheet')
  p.fill('#dayPause','0');p.click('#saveDay');assert '250ч' in text('payMonth')
  day(16);p.locator('#quick button').first.tap();p.click('#saveDay')
  assert '238,5ч' in text('payMonth') and '357750' in text('payOutput')
  p.click('#periodTitle');p.locator('#periodInfo').evaluate("e=>e.scrollIntoView({block:'center'})");shot('period-pay')
  snap=state();p.click('#chooseSchedule');p.fill('#effectiveMonth','2027-03');p.fill('#shiftPause','45');save()
  assert state()['schedules'][0]==snap['schedules'][0] and state()['schedules'][1]['value']['pause']==45
  assert text('payOutput').find('357750')>=0
  old=state();backup()
  with p.expect_download() as download:p.click('#backupExport')
  data=download.value.path().read_bytes()
  p.click('#cancelSettings');day(14);p.fill('#actual','6');p.click('#saveDay');assert state()!=old
  backup()
  import json
  bad=json.loads(data);bad['history']['schedules'][0]['value']['pause']=720
  p.set_input_files('#backupFile',{'name':'bad.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
  p.wait_for_timeout(120);assert state()['worked']['2027-01-14']==6 and not p.is_enabled('#backupImport')
  p.set_input_files('#backupFile',{'name':'ok.json','mimeType':'application/json','buffer':data})
  p.check('#backupConfirm');p.click('#backupImport');p.reload();p.wait_for_selector('#payOutput .amount')
  result=state();result.pop('revision');old.pop('revision');assert old==result
  assert '357750' in text('payOutput')
  p.click('#openSettings');p.fill('#effectiveMonth','2028-01');group('Зарплата');p.click('#periodSettings summary')
  p.fill('#periodDay','31');save()
  def jump(id,val):
   if not p.is_visible('#yearSelect'):p.click('#periodToggle')
   p.select_option('#'+id,str(val))
  jump('yearSelect',2028)
  assert '31.01.2028' in text('periodTitle') and '28.02.2028' in text('periodTitle')
  jump('monthJump',1)
  assert '29.02.2028' in text('periodTitle') and '30.03.2028' in text('periodTitle')
  jump('monthJump',2)
  assert '31.03.2028' in text('periodTitle')
  assert not errors,errors
  print(w,mode,'PASS pause, period, overtime, one day, absence, history, JSON restore',flush=True)
  p.close()
