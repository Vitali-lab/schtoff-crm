# -*- coding: utf-8 -*-
import json, os, re
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter

WORK=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
cat=json.load(open(os.path.join(WORK,'site/data/catalog.json'),encoding='utf-8'))
recs=cat['records']; cats=cat['cats']
# apply prices.json
pp=os.path.join(WORK,'site/data/prices.json')
label=''
if os.path.exists(pp):
    pj=json.load(open(pp,encoding='utf-8')); label=pj.get('updated_label','')
    for r in recs:
        p=pj.get('prices',{}).get(str(r['id']))
        if p:
            r['price']=p.get('price')
            r['old_price']=p.get('old_price') if (p.get('old_price') and p.get('price') and p['old_price']>p['price']) else None

def fmt(n): return f"{n:,}".replace(',', ' ')
thin=Side(style='thin',color='E4E7EC'); border=Border(left=thin,right=thin,top=thin,bottom=thin)
hf=PatternFill('solid',fgColor='101828'); hfont=Font(name='Calibri',size=10,bold=True,color='FFFFFF')
bfont=Font(name='Calibri',size=10,color='101828'); mfont=Font(name='Calibri',size=9,color='667085'); bold=Font(name='Calibri',size=10,bold=True,color='101828')
wrap=Alignment(wrap_text=True,vertical='top'); center=Alignment(horizontal='center',vertical='center',wrap_text=True); alt=PatternFill('solid',fgColor='F9FAFB'); saleFill=PatternFill('solid',fgColor='FEF3F2')

def style_sheet(ws, headers, widths, rows, title, subtitle):
    ws.sheet_view.showGridLines=False
    ncol=len(headers)
    ws.merge_cells(start_row=1,start_column=1,end_row=1,end_column=ncol)
    c=ws.cell(row=1,column=1,value=title); c.font=Font(name='Calibri',size=14,bold=True,color='101828'); ws.row_dimensions[1].height=24
    ws.merge_cells(start_row=2,start_column=1,end_row=2,end_column=ncol)
    c=ws.cell(row=2,column=1,value=subtitle); c.font=mfont
    for j,h in enumerate(headers,1):
        cell=ws.cell(row=3,column=j,value=h); cell.font=hfont; cell.fill=hf; cell.alignment=center; cell.border=border
    ws.row_dimensions[3].height=30
    for i,vals in enumerate(rows,4):
        for j,v in enumerate(vals,1):
            cell=ws.cell(row=i,column=j,value=v); cell.font=bold if j==2 else bfont; cell.alignment=wrap; cell.border=border
            if i%2==1: cell.fill=alt
        ws.row_dimensions[i].height=32
    for j,w in enumerate(widths,1): ws.column_dimensions[get_column_letter(j)].width=w
    ws.freeze_panes=ws.cell(row=4,column=3)
    ws.auto_filter.ref=f"A3:{get_column_letter(ncol)}{3+len(rows)}"
    ws.print_title_rows='3:3'; ws.page_setup.orientation='landscape'; ws.page_setup.fitToWidth=1; ws.sheet_properties.pageSetUpPr.fitToPage=True

wb=Workbook(); ws=wb.active; ws.title='Все товары'
def spec_text(r):
    c=cats[r['category']]
    parts=[]
    for f in c['fields']:
        if f['key']=='price': continue
        v=(r.get('specs') or {}).get(f['key'],'')
        if v: parts.append(f"{f['label']}: {v}")
    return '; '.join(parts)
rows=[]
for r in sorted(recs,key=lambda x:(x['category'], (x.get('price') is None), x.get('price') or 0)):
    sale='да' if (r.get('old_price') and r.get('price') and r['old_price']>r['price']) else ('акция' if 'акция' in r['name'].lower() else '')
    rows.append([cats[r['category']]['plural'], 'SCHTOFF' if r['brand']=='Schtoff' else r['brand'], r['model'], r.get('price') if r.get('price') is not None else 'по запросу', r.get('old_price') or '', sale, r.get('highlight',''), spec_text(r), r['url']])
headers=['Категория','Бренд','Модель','Цена, BYN','Старая цена','Акция','Коротко','Характеристики','Ссылка']
style_sheet(ws, headers, [22,12,38,12,12,9,58,70,32], rows, 'SCHTOFF CRM · Все товары каталога schtoff.by', f'427 товаров · 12 категорий · цены на {label} · обновляется скриптом scripts/update-prices.mjs')
for i in range(4,4+len(rows)):
    ws.cell(row=i,column=9).font=Font(name='Calibri',size=9,color='175CD3',underline='single'); ws.cell(row=i,column=9).hyperlink=ws.cell(row=i,column=9).value

for key,c in cats.items():
    arr=[r for r in recs if r['category']==key]
    arr.sort(key=lambda x:((x.get('price') is None), x.get('price') or 0, x['model']))
    fields=[f for f in c['fields'] if f['key']!='price']
    hs=['Бренд','Модель','Цена, BYN','Старая цена']+[f['label'] for f in fields]+['Ссылка']
    rows=[]
    for r in arr:
        vals=['SCHTOFF' if r['brand']=='Schtoff' else r['brand'], r['model'], r.get('price') if r.get('price') is not None else 'по запросу', r.get('old_price') or '']
        sp=r.get('specs') or {}
        for f in fields: vals.append(sp.get(f['key'],''))
        vals.append(r['url']); rows.append(vals)
    name=re.sub(r'[\\/*?:\[\]]','',c['plural'])[:31]
    wsx=wb.create_sheet(name)
    widths=[11,36,11,11]+[22 if f['key'] not in ('features',) else 44 for f in fields]+[30]
    style_sheet(wsx, hs, widths, rows, f"SCHTOFF CRM · {c['plural']} ({len(arr)})", f"{c['one']} · цены на {label}")
    link_col=len(hs)
    for i in range(4,4+len(rows)):
        cell=wsx.cell(row=i,column=link_col); cell.font=Font(name='Calibri',size=9,color='175CD3',underline='single'); cell.hyperlink=cell.value

# instruction
wsi=wb.create_sheet('Инструкция',0); wsi.sheet_view.showGridLines=False
wsi.column_dimensions['A'].width=110
lines=[
 ('SCHTOFF CRM · справочник продавца — выгрузка каталога', 16, True),
 (f'Цены актуальны на {label}. Источник: schtoff.by (WooCommerce Store API).', 10, False),
 ('',10,False),
 ('Что внутри:', 12, True),
 ('• «Все товары» — 427 товаров всех 12 категорий с поиском и фильтрами.',10,False),
 ('• 12 листов по категориям — характеристики в отдельных столбцах, удобно сравнивать.',10,False),
 ('• Цена «по запросу» — на сайте цена не опубликована.',10,False),
 ('',10,False),
 ('Как обновляются цены:',12,True),
 ('• Скрипт scripts/update-prices.mjs забирает актуальные цены с schtoff.by и пишет site/data/prices.json.',10,False),
 ('• GitHub Actions запускает его каждый день в 07:00 по Минску и публикует сайт на GitHub Pages.',10,False),
 ('• Этот Excel-файл — снимок на дату выше; для свежих цен откройте сайт или запустите скрипт вручную.',10,False),
]
for i,(t,sz,b) in enumerate(lines,1):
    c=wsi.cell(row=i,column=1,value=t); c.font=Font(name='Calibri',size=sz,bold=b,color='101828'); c.alignment=Alignment(wrap_text=True,vertical='top')

out=os.path.join(WORK,'site','Schtoff_catalog_tablica.xlsx'); wb.save(out); print('saved',out, os.path.getsize(out), 'records', len(recs))
