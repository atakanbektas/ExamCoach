// Run `before`, restart the test API, then run `after`. Uses test database only.
import fs from 'node:fs';
const base='http://127.0.0.1:5081/api';
const login=await fetch(base+'/auth/login',{method:'POST',headers:{'Content-Type':'application/json','X-Requested-With':'KPSS2028'},body:JSON.stringify({username:'atakan',password:'1234'})});
if(!login.ok)throw Error('Test login failed');
const cookie=login.headers.getSetCookie().map(x=>x.split(';')[0]).join('; ');
async function req(path,body){const res=await fetch(base+path,{headers:{Cookie:cookie,'X-Requested-With':'KPSS2028','Content-Type':'application/json'},method:body?'POST':'GET',body:body?JSON.stringify(body):undefined});if(!res.ok)throw Error(path+': '+res.status);return res.json();}
const file='/tmp/examcoach-persistence.json';
if(process.argv[2]==='before'){
 const cat=await req('/catalog');const q=await req('/questions',{topicId:cat.topics[0].id,text:'Persistence '+crypto.randomUUID(),explanation:'kalıcı',type:'Metin',shuffle:true,source:'test',difficulty:'',tags:'',options:['a','b','c','d','e'].map((text,i)=>({text,isCorrect:i===2})),images:[]});
 const t=await req('/tests',{subjectId:null,topicIds:[cat.topics[0].id],count:500,filter:'Tümü',mode:'Sınav'});const session=await req('/tests/'+t.id);const question=await req('/questions/'+q.id);await req(`/tests/${t.id}/questions/${q.id}/answer`,{optionId:question.options[2].id});
 fs.writeFileSync(file,JSON.stringify({question,session:await req('/tests/'+t.id),report:await req('/workbook/report')}));console.log('Persistence baseline recorded in test database.');
}else{
 const b=JSON.parse(fs.readFileSync(file,'utf8'));const q=await req('/questions/'+b.question.id);const t=await req('/tests/'+b.session.id);const report=await req('/workbook/report');
 for(const [name,a,c] of [['question',q,b.question],['unfinished test and option order',t,b.session],['video progress',report,b.report]])if(JSON.stringify(a)!==JSON.stringify(c))throw Error(name+' changed after restart');
 console.log('PASS: question, unfinished test, selected option, option order, video records and watch progress survived API restart.');
}
