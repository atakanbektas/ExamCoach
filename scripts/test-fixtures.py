import openpyxl,io,zipfile,pathlib,tempfile
from PIL import Image
root=pathlib.Path(tempfile.gettempdir())/'examcoach-fixtures';root.mkdir(exist_ok=True)
b=io.BytesIO();Image.new('RGB',(1200,700),'#d8eee8').save(b,format='PNG');(root/'map.png').write_bytes(b.getvalue())
w=openpyxl.Workbook();s=w.active
s.append(['Ders','Konu','AltKonu','Soru','DogruCevap','YanlisCevap1','YanlisCevap2','YanlisCevap3','YanlisCevap4','Aciklama','Kaynak','Zorluk','GorselDosya','SiklariKaristir','SoruTipi','DogruSik'])
s.append(['Tarih','Giriş','','Excel testi sabit soru','Doğru','Yanlış 1','Yanlış 2','Yanlış 3','Yanlış 4','Açıklama','Test','Kolay','','Evet','Metin',''])
s.append(['Coğrafya','Giriş','','Görsel aktarım testi','','','','','','Açıklama','Test','Orta','map.png','Hayır','Gorsel','C'])
s.append(['Bilinmeyen ders','Kayıp konu','','Hatalı satır','A','B','C','D','E','','','','','Evet','Metin',''])
s.append(['Tarih','Giriş','','Excel testi sabit soru','Doğru','Yanlış 1','Yanlış 2','Yanlış 3','Yanlış 4','Açıklama','Test','Kolay','','Evet','Metin',''])
x=io.BytesIO();w.save(x)
with zipfile.ZipFile(root/'questions.zip','w') as z:z.writestr('sorular.xlsx',x.getvalue());z.writestr('map.png',b.getvalue())

objects=[b'<< /Type /Catalog /Pages 2 0 R >>',b'<< /Type /Pages /Kids [3 0 R] /Count 1 >>',b'<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 300] /Contents 4 0 R >>',b'<< /Length 0 >>\nstream\n\nendstream']
pdf=b'%PDF-1.4\n';offsets=[0]
for i,obj in enumerate(objects,1):
 offsets.append(len(pdf));pdf+=f'{i} 0 obj\n'.encode()+obj+b'\nendobj\n'
xref=len(pdf);pdf+=b'xref\n0 5\n0000000000 65535 f \n'
for offset in offsets[1:]:pdf+=f'{offset:010} 00000 n \n'.encode()
pdf+=f'trailer\n<< /Size 5 /Root 1 0 R >>\nstartxref\n{xref}\n%%EOF'.encode()
(root/'lesson.pdf').write_bytes(pdf)
# New flat-topic template, while questions.zip remains the legacy compatibility fixture.
s.delete_cols(3);w.save(root/'questions-flat.xlsx')
