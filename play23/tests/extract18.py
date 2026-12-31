import xlrd,hashlib,json,re
from pathlib import Path
D={}
for y in [2025,2026,2027]:
 p=Path('../'+str(y-2000)+'.xls')
 s=xlrd.open_workbook(str(p)).sheet_by_index(0)
 rows=[s.row_values(i)[2:12] for i in range(10,29) if str(s.cell_value(i,1)).lower().strip('* ') in 'январь февраль март апрель май июнь июль август сентябрь октябрь ноябрь декабрь год'.split()]
 assert len(rows)==13
 D[y]=dict(sha256=hashlib.sha256(p.read_bytes()).hexdigest(),rows=rows)
Path('tests/ministry18.json').write_text(json.dumps(D,ensure_ascii=False))
