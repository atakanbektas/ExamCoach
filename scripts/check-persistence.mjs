import {tmpdir} from 'node:os';
import {join} from 'node:path';
// Run `before`, restart the test API, then run `after`. Uses test database only.
import fs from 'node:fs';
import {createHash} from 'node:crypto';
const base=(process.env.EXAMCOACH_TEST_URL??'http://127.0.0.1:5081')+'/api';
const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'KPSS2028'},body:JSON.stringify({username:'atakan',password:'1234'})});
if(!login.ok)throw Error('Test login failed');
const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
async function req(path,body){const res=await fetch(base+path,{headers:{Cookie:cookie,'X-Requested-With':'KPSS2028','Content-Type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});if(!res.ok)throw Error(path+': '+res.status);return res.json();}
const file=process.env.EXAMCOACH_PERSISTENCE_FILE??join(tmpdir(),'examcoach-persistence.json');
async function imageHash(id){const r=await fetch(base+'/files/'+id,{headers:{Cookie:cookie}});if(!r.ok)throw Error('Image not accessible: '+r.status);return createHash('sha256').update(Buffer.from(await r.arrayBuffer())).digest('hex');}
if(process.argv[2]==='before'){
 const cat=await req('/catalog');const q=await req('/questions',{topicId:cat.topics[0].id,text:'Persistence '+crypto.randomUUID(),explanation:'kalıcı',type:'Metin',shuffle:true,source:'test',difficulty:'',tags:'',options:['a','b','c','d','e'].map((text,i)=>({text,isCorrect:i===2})),images:[]});
 const t=await req('/tests',{subjectId:null,topicIds:[cat.topics[0].id],count:500,filter:'Tümü',mode:'Sınav'});const session=await req('/tests/'+t.id);const question=await req('/questions/'+q.id);await req(`/tests/${t.id}/questions/${q.id}/answer`,{optionId:question.options[2].id});
 const files={};for(const q of await req('/questions'))for(const im of q.images)files[im.fileId]=await imageHash(im.fileId);
 fs.writeFileSync(file,JSON.stringify({files,question,session:await req('/tests/'+t.id),report:await req('/workbook/report')}));console.log('Persistence baseline recorded in test database.');
}else{
 const b=JSON.parse(fs.readFileSync(file,'utf8'));const q=await req('/questions/'+b.question.id);const t=await req('/tests/'+b.session.id);const report=await req('/workbook/report');
 for(const [name,a,c] of [['question',q,b.question],['unfinished test and option order',t,b.session],['video progress',report,b.report]])if(JSON.stringify(a)!==JSON.stringify(c))throw Error(name+' changed after restart');
 for(const [id,hash] of Object.entries(b.files??{}))if(await imageHash(id)!==hash)throw Error('Image changed: '+id);
 console.log('PASS: question, unfinished test, selected option, option order, video records, watch progress and image checksums preserved.');
}
