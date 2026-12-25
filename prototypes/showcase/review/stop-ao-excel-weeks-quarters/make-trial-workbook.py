"""The invented workbook of the trial: python3 make-trial-workbook.py <out.xlsx>"""
import openpyxl, random, math
from openpyxl.utils import get_column_letter as L
random.seed(11)
wb=openpyxl.Workbook(); c=wb.active; c.title="表紙"; c["B3"]="フィットネスクラブ 売上集計"; c["B5"]="作成：営業企画部"
ws=wb.create_sheet("四半期売上")
ws["A1"]="店舗別 四半期売上"; ws["O1"]="単位：千円"
for i,h in enumerate(["地域","店舗","会員種別"]): ws.cell(3,i+1,h); ws.merge_cells(start_row=3,end_row=4,start_column=i+1,end_column=i+1)
for y in range(3):
    ws.cell(3,4+4*y,f"{2023+y}年度"); ws.merge_cells(start_row=3,end_row=3,start_column=4+4*y,end_column=7+4*y)
    for q in range(4): ws.cell(4,4+4*y+q,f"{q+1}Q")
ws.cell(3,16,"合計"); ws.merge_cells("P3:P4")
data={"東京":[("渋谷",1.7),("池袋",1.4),("立川",.9),("品川",1.2)],"神奈川":[("横浜",1.3),("川崎",1.0),("藤沢",.6)],"大阪":[("梅田",1.5),("難波",1.1),("堺",.55)]}
kinds=[("レギュラー",1.0),("平日昼",.35),("法人",.6),("ナイト",.45)]
r=5; grand=[0]*12
for a,(reg,stores) in enumerate(data.items()):
    top=r; sub=[0]*12
    for b,(s,k) in enumerate(stores):
        t2=r; g=[.02,-.01,.035,.0,.015,.05,-.02,.01,-.025,.03][(a*4+b)%10]
        for (kd,m) in kinds:
            ws.cell(r,3,kd)
            row=[round(9000*k*m*(1+g+(.02 if kd=="法人" else -.012 if kd=="平日昼" else 0))**q*(1+[.08,.02,-.06,-.04][q%4])*random.uniform(.94,1.06)) for q in range(12)]
            if s=="川崎" and kd=="ナイト": row=[None]*5+row[5:]
            for q,v in enumerate(row):
                ws.cell(r,4+q,v if v is not None else "－"); 
                if v: sub[q]+=v; grand[q]+=v; ws.cell(r,4+q).number_format='#,##0'
            ws.cell(r,16,sum(v for v in row if v)); r+=1
        ws.cell(t2,2,s+"店"); ws.merge_cells(start_row=t2,end_row=r-1,start_column=2,end_column=2)
    ws.cell(top,1,reg); ws.merge_cells(start_row=top,end_row=r-1,start_column=1,end_column=1)
    ws.cell(r,1,reg+" 計"); 
    for q in range(12): ws.cell(r,4+q,sub[q])
    ws.cell(r,16,sum(sub)); r+=1
ws.cell(r,1,"総合計")
for q in range(12): ws.cell(r,4+q,grand[q])
ws.cell(r,16,sum(grand)); ws.cell(r+1,1,"※法人は請求ベース")
print(sum(grand), r)
import sys; wb.save(sys.argv[1])
