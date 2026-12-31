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
 orig=json.loads(raw());orig.pop('revision');orig.pop('days');orig.pop('view');orig['schema']=1
 old=json.dumps(orig,ensure_ascii=False)
 p.evaluate('v=>{localStorage.removeItem("calendar-kz-history-v2");localStorage.setItem("calendar-kz-history-v1",v)}',old);p.reload()
 assert p.evaluate('localStorage.getItem("calendar-kz-history-v1")')==old
 before=raw()
 assert json.loads(before)['schema']==2
 p.evaluate("()=>{Storage.prototype.setItem=()=>{throw new DOMException('QuotaExceededError')}}")
 p.locator('#grid button.work').first.click();p.click('#noteBlock summary');p.fill('#memo','Проверка сохранения');p.click('#saveDay')
 assert raw()==before and p.is_visible('#daySheet') and 'не сохранены' in p.inner_text('#badDay')
 p.reload()
 (p.is_visible('#yearSelect') or p.click('#periodToggle'));p.select_option('#yearSelect','2028');assert 'Предварительный' in p.inner_text('#estimate')
 assert p.locator('#grid button.work').count()>0 and '—' in p.inner_text('#hoursRow')
 p.click('#openSettings');p.click('#about summary')
 assert p.is_disabled('#checkUpdate') and p.locator('#repoInfo a').count()==0
 print('Legacy startup + unchanged original, quota rollback, forecast without norm, repository gate PASS')
