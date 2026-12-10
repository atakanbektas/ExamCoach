import openpyxl,io,zipfile,pathlib
from PIL import Image
root=pathlib.Path('/tmp/examcoach-fixtures');root.mkdir(exist_ok=True)
b=io.BytesIO();Image.new('RGB',(1200,700),'#d8eee8').save(b,format='PNG');(root/'map.png').write_bytes(b.getvalue())
w=openpyxl.Workbook();s=w.active
s.append(['Ders','Konu','AltKonu','Soru','DogruCevap','YanlisCevap1','YanlisCevap2','YanlisCevap3','YanlisCevap4','Aciklama','Kaynak','Zorluk','GorselDosya','SiklariKaristir','SoruTipi','DogruSik'])
s.append(['Tarih','Giriş','','Excel testi sabit soru','Doğru','Yanlış 1','Yanlış 2','Yanlış 3','Yanlış 4','Açıklama','Test','Kolay','','Evet','Metin',''])
s.append(['Coğrafya','Giriş','','Görsel aktarım testi','','','','','','Açıklama','Test','Orta','map.png','Hayır','Gorsel','C'])
s.append(['Bilinmeyen ders','Kayıp konu','','Hatalı satır','A','B','C','D','E','','','','','Evet','Metin',''])
s.append(['Tarih','Giriş','','Excel testi sabit soru','Doğru','Yanlış 1','Yanlış 2','Yanlış 3','Yanlış 4','Açıklama','Test','Kolay','','Evet','Metin',''])
x=io.BytesIO();w.save(x)
with zipfile.ZipFile(root/'questions.zip','w') as z:z.writestr('sorular.xlsx',x.getvalue());z.writestr('map.png',b.getvalue())
