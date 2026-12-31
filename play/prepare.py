"""Generate only the Play compilation inputs, without touching GitHub sources."""
from pathlib import Path
import hashlib, shutil, sys, html
root=Path(__file__).resolve().parent.parent
dest=Path(sys.argv[1]).resolve()
dest.mkdir(parents=True,exist_ok=False)
# Pin every compilation/transform input; docs/testing signup can evolve independently.
from pathlib import PurePosixPath
import re
expected={'AndroidManifest.xml','play/prepare.py','play/build.sh','play/audit.py','play/privacy.txt'}
for folder in ('assets','res','src'):
 expected.update(p.relative_to(root).as_posix() for p in (root/folder).rglob('*') if p.is_file())
seen=set()
for row in (root/'play/INPUTS.sha256').read_text().splitlines():
 digest,name=row.split('  ',1)
 path=PurePosixPath(name)
 if not re.fullmatch('[0-9a-f]{64}',digest) or path.is_absolute() or '..' in path.parts or name not in expected or name in seen:raise ValueError('invalid compilation pin: '+name)
 f=root/name
 if f.is_symlink() or not f.resolve().is_relative_to(root.resolve()) or hashlib.sha256(f.read_bytes()).hexdigest()!=digest:raise ValueError('compilation pin mismatch: '+name)
 seen.add(name)
if seen!=expected:raise ValueError('incomplete compilation input manifest')
def change(s,a,b):
 if s.count(a)!=1:raise ValueError(a)
 return s.replace(a,b)
def cut(s,a,b,replacement=''):
 return change(s,s[s.index(a):s.index(b,s.index(a))],replacement)
for name in ('res','assets'):shutil.copytree(root/name,dest/name)
m=(root/'AndroidManifest.xml').read_text()
m=change(m,'versionCode="16" android:versionName="1.2.1"','versionCode="17" android:versionName="1.2.2"')
m=change(m,'targetSdkVersion="35"','targetSdkVersion="36"')
m=change(m,'enableOnBackInvokedCallback="false"','enableOnBackInvokedCallback="true"')
m=''.join(line for line in m.splitlines(True) if 'REQUEST_INSTALL_PACKAGES' not in line and '.InstallResult' not in line)
(dest/'AndroidManifest.xml').write_text(m)
path=Path('src/com/timontools/productioncalendar/kz')
src=root/path
out=dest/path
out.mkdir(parents=True)
for name in ['Alerts.java','ReminderQueue.java','Nbk.java']:shutil.copyfile(src/name,out/name)
p=(src/'Policy.java').read_text()
(out/'Policy.java').write_text('package com.timontools.productioncalendar.kz;\nimport java.time.*;\nfinal class Policy {\n'+p[p.index(' static final String APP'):p.index(' static final String ASSET')]+p[p.index(' static long instant'):p.index(' static boolean due')]+'}\n')
s=(src/'MainActivity.java').read_text()
s=change(s,'Updates.verify(this);','')
s=change(s,'(Updates.PUBLIC&&Policy.external(u.toString()))','false')
s=change(s,'(SOURCES.contains(u.toString())||false)','SOURCES.contains(u.toString())')
s=change(s,'"https://boosty.to/timons_tools"','"https://github.com/doctorcto99-sketch/production-calendar-kz","https://github.com/doctorcto99-sketch/production-calendar-kz/issues"')
s=''.join(line for line in s.splitlines(True) if 'boolean publicRepo()' not in line and 'void checkUpdate()' not in line)
s=change(s,'super.onCreate(state);','''super.onCreate(state);
  if(Build.VERSION.SDK_INT>=33) Back33.register(this);''')
s=change(s,' @Override public void onBackPressed(){',''' private static final class Back33 {
  static void register(MainActivity activity){
   activity.getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT,activity::handleBack);
  }
 }
 @Override public void onBackPressed(){handleBack();}
 private void handleBack(){''')
(out/'MainActivity.java').write_text(s)
app=dest/'assets/app.mjs'
s=change(app.read_text(),'if (window.NativeCalendar?.publicRepo?.()) {','{')
s=cut(s,'    $("checkUpdate").disabled','\n  }')
app.write_text(s)
index=dest/'assets/index.html'
s=change(index.read_text(),'1.2.1 · сборка 16','1.2.2 · сборка 17')
s=cut(s,'<a href="https://boosty.to/','<p id="repoInfo"', '<span>Google Play</span></p>')
s=cut(s,'Проверка обновлений доступна в Android.', '<p>Казахстан · Android','</p><p>Обновления через Google Play.</p>')
s=change(s,'<details class="settingsGroup" id="about">','<details class="settingsGroup" id="privacy"><summary>Конфиденциальность</summary>'+''.join('<p>'+html.escape(x)+'</p>' for x in (root/'play/privacy.txt').read_text().strip().split('\n\n'))+'</details><details class="settingsGroup" id="about">')
s=change(s,'Зарплата и удержания — оценка.','С 2028 года план предварительный, официальные нормы не загружены. Зарплата и удержания — оценка.')
index.write_text(s)
