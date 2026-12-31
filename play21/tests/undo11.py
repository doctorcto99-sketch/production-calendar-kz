"""Force storage write failures in a disposable Chromium profile."""
from playwright.sync_api import sync_playwright
import os,sys,json,zipfile,hashlib
apk=zipfile.ZipFile(sys.argv[1])
def handler(route):
 name=route.request.url.split('/')[-1]
 try:data=apk.read('assets/'+name)
 except KeyError:return route.abort()
 route.fulfill(body=data,content_type={'mjs':'text/javascript','js':'text/javascript','html':'text/html','css':'text/css'}[name.split('.')[-1]])
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ["CHROME"],args=['--disable-gpu'])
 p=b.new_page(viewport={'width':360,'height':860});p.set_default_timeout(5000);p.route('**/*',handler)
 p.goto('https://appassets.androidplatform.net/index.html')
 def raw():return p.evaluate('localStorage.getItem("calendar-kz-history-v2")')
 def rate():return json.loads(raw())['pays'][0]['value']['rate']
 def group(s):p.locator('#settingsDialog').get_by_text(s,exact=True).first.click()
 def backup():p.click('#openSettings');group('Резервная копия (локально)')
 def save(value=None):
  p.click('#openSettings')
  if value:
   group('Зарплата');p.fill('#payRate',str(value))
  group('История работы');p.check('#confirmHistory');p.click('#doneSettings')
  assert not p.is_visible('#settingsDialog')
 def fail(on):
  if on:p.evaluate("()=>{window.originalSet=Storage.prototype.setItem;Storage.prototype.setItem=()=>{throw new DOMException('QuotaExceededError')}}")
  else:p.evaluate("()=>{Storage.prototype.setItem=window.originalSet}")
 assert rate() is None
 h=json.loads(raw());h['pays'][0]['value']['rate']=7777
 backup()
 p.set_input_files('#backupFile',{'name':'example.json','mimeType':'application/json','buffer':json.dumps({'format':'calendar-kz-local-v2','history':h}).encode()})
 p.check('#backupConfirm');p.click('#backupImport');assert rate()==7777
 save();assert rate()==7777
 backup()
 before=raw();fail(True)
 p.once('dialog',lambda d:d.accept());p.click('#rollback')
 assert raw()==before and p.is_visible('#rollback') and p.is_enabled('#undoHistory')
 fail(False)
 p.once('dialog',lambda d:d.accept());p.click('#rollback')
 assert rate() is None
 p.click('#openSettings');group('История работы');assert p.is_disabled('#undoHistory')
 p.dispatch_event('#undoHistory','click');assert rate() is None
 p.reload();assert rate() is None
 save(4321);assert rate()==4321
 p.click('#openSettings');group('История работы');assert p.is_enabled('#undoHistory')
 fail(True);before=raw();p.click('#undoHistory');assert raw()==before and p.is_enabled('#undoHistory')
 fail(False);p.click('#undoHistory');assert rate() is None
 p.reload();assert rate() is None
 print('7777 rollback, stale undo, reload, ordinary undo and both quota failures PASS')
