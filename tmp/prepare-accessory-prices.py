import json,re
from pathlib import Path
out=Path('reports/accessory-prices-2026-12-03')
db=json.load(open('tmp/pdfs/db-variants.json')); by={v['sku']:v for v in db}
assert len(by)==len(db)
trans=str.maketrans('АВЕКМНОРСТХ','ABEKMHOPCTX')
hold={s:'Подозрительно сильное снижение цены' for s in ['G2705','MK2673','G2788','TC2750','TC2755']}
hold.update({s:'Цвет в PDF отличается от сайта' for s in ['BK2714','DR2274','DR2271','BZ2616','BZ2617','PS2318','T2274L4','G2765']})
hold.update({s:'В двух колонках PDF разные артикулы: ZQ и G' for s in ['ZQ2609','ZQ2610']})
rows=[]
for file in sorted(Path('tmp/pdfs').glob('*.txt')):
 for line in file.read_text().splitlines():
  m=re.match(r'^\s*([A-ZА-Я]+\d+[A-ZА-Я0-9]*)\s',line)
  p=re.search(r'(\d[\d ]*)\s+₸',line)
  if not(m and p):continue
  sku=m[1].translate(trans); price=int(p[1].replace(' ','')); v=by.get(sku)
  reason=hold.get(sku) or ('Артикул отсутствует в БД' if not v else None)
  rows.append(dict(sku=sku,price=price,oldPrice=float(v['retail_price']) if v else None,id=v['id'] if v else None,productId=v['product_id'] if v else None,name=v['name'] if v else None,color=v['color_label'] if v else None,source=file.with_suffix('.pdf').name,sourceRow=line.strip(),status='question' if reason else ('unchanged' if price==float(v['retail_price']) else 'update'),reason=reason))
assert len({r['sku'] for r in rows})==len(rows)
(out/'manifest.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2)+'\n')
summary={s:sum(r['status']==s for r in rows) for s in ['update','unchanged','question']}
print(summary,'total',len(rows))
for r in rows:
 if r['status']=='question':print(r['sku'],r['oldPrice'],'->',r['price'],r['reason'])
