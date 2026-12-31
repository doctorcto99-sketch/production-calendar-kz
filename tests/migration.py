import sys,os,zipfile
from pathlib import Path
from playwright.sync_api import sync_playwright
old,new=map(Path,sys.argv[1:])
def reader(p):
 if p.is_dir():return lambda name:(p/name).read_bytes()
 z=zipfile.ZipFile(p);assert z.testzip()==None
 return lambda name:z.read(('assets/' if p.suffix=='.apk' else 'dist/')+name)
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=os.environ.get("CHROME"),args=['--disable-gpu'])
 p=b.new_page(viewport={'width':360,'height':810},service_workers='block')
 p.set_default_timeout(4000)
 get=reader(old)
 def handle(r):
  name=r.request.url.split('/')[-1]
  try:data=get(name)
  except (KeyError,OSError):return r.abort()
  r.fulfill(body=data,content_type={'js':'text/javascript','mjs':'text/javascript','html':'text/html','css':'text/css'}.get(name.split('.')[-1],'application/octet-stream'))
 p.route('**/*',handle)
 p.goto('https://appassets.androidplatform.net/index.html')
 p.click('#openSettings')
 p.get_by_text('Оплата',exact=True).first.click()
 p.select_option('#payKind','salary');p.fill('#payRate','588000')
 p.get_by_text("История работы",exact=True).click()
 p.check('#confirmHistory');p.click('#doneSettings')
 assert not p.is_visible('dialog')
 p.locator('#grid .day.work').first.click()
 p.get_by_label('Фактические часы выбранной даты').fill('0')
 p.get_by_text('Сохранить часы даты').click()
 def state():return p.evaluate('JSON.parse(localStorage.getItem("calendar-kz-history-v1"))')
 saved=state()
 assert 0 in saved['worked'].values()
 p.click('#openSettings')
 p.get_by_text('Резервная копия (локально)',exact=True).click()
 with p.expect_download() as download:p.click('#backupExport')
 backup={'name':'V8.json','mimeType':'application/json','buffer':download.value.path().read_bytes()}
 get=reader(new)
 p.close()
 p=b.new_page(viewport={'width':360,'height':810},service_workers='block')
 p.set_default_timeout(5000)
 p.route('**/*',handle)
 p.goto('https://appassets.androidplatform.net/index.html')
 assert state()!=saved
 p.click('#openSettings')
 p.get_by_text('Резервная копия (локально)',exact=True).click()
 p.set_input_files('#backupFile',backup)
 p.check('#backupConfirm');p.click('#backupImport')
 p.reload()
 p.wait_for_selector('#payOutput .amount')
 loaded=p.evaluate("JSON.parse(localStorage.getItem(\"calendar-kz-history-v2\"))")
 assert loaded.pop("days")=={} and loaded.pop("view")==1 and loaded.pop("revision")>0
 assert loaded.pop("schema")==2 and saved.pop("schema")==1 and saved==loaded
 assert '588' in p.inner_text('#payOutput') and 'Ручной режим' in p.inner_text('#payOutput')
 print(old.name,new.name,'V8 export and 1.0 fresh context import incl. zero and salary. PASS')
