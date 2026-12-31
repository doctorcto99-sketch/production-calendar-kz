"""Switch local WebView resources on the same Chromium origin. Does not install APK."""
import os,sys,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
old=Path(sys.argv[1])/'assets'
apk=zipfile.ZipFile(sys.argv[2])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ['CHROME'],args=['--disable-gpu'])
 p=b.new_page(viewport={'width':360,'height':640},is_mobile=True,has_touch=True,locale='ru-RU')
 p.clock.set_fixed_time('2027-01-03T06:00:00Z')
 updated=False
 def serve(r):
  n=r.request.url.split('/')[-1]
  try:body=apk.read('assets/'+n) if updated else (old/n).read_bytes()
  except (KeyError,OSError):return r.abort()
  r.fulfill(body=body,content_type={'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css'}[n.split('.')[-1]])
 p.route('**/*',serve);p.set_default_timeout(4000)
 p.goto('https://appassets.androidplatform.net/index.html')
 p.click('#chooseSchedule');p.click('#shiftBtn');p.click('[data-cycle="22"]')
 p.fill('#anchor','2027-01-01');p.select_option('#phase','work');p.fill('#shiftHours','12');p.click('#applyShift')
 p.locator('#payGroup>summary').click()
 p.fill('#payRate','1500')
 p.get_by_text('История работы',exact=True).click();p.check('#confirmHistory');p.click('#doneSettings')
 p.locator('#grid button').nth(4).tap();p.click('#editBlock summary');p.fill('#actual','8')
 p.click('#noteBlock summary');p.fill('#memo','Проверка');p.click('#saveDay')
 def raw():return p.evaluate("localStorage.getItem('calendar-kz-history-v2')")
 before=raw()
 gross=p.locator('#payOutput .amount').first.inner_text()
 updated=True;p.reload();p.wait_for_selector('#payOutput .amount')
 assert not p.is_visible('#guide')
 assert p.locator('#dayPause').count()==1 and raw()==before and gross==p.locator('#payOutput .amount').first.inner_text()
 p.locator('#grid button').nth(4).tap()
 assert p.input_value('#actual')=='8' and p.input_value('#memo')=='Проверка'
 print('PASS same origin '+(sys.argv[3] if len(sys.argv)>3 else 'v1.1.1')+' to v1.2.2, identical raw history, 22/22, note, paid fact, gross')
