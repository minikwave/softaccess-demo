'use strict';
const $ = id=>document.getElementById(id);
const say = (id,text)=>{ $(id).textContent=text };
function node(tag,text) {const el=document.createElement(tag); el.textContent=text; return el}
const two=n=>String(n).padStart(2,'0');
const records = new Map();
const session=$('session'), intent=$('intent'), caseList=REVIEW_CASES;
let current, route;
const key = id=>session.value+'/'+id;
function progress(){
  const passed=caseList.filter(c=>records.get(key(c.case_id))?.passed).length;
  $('progress').value=passed;
  say('tested',passed+' / '+caseList.length);
  Array.from($('selector').children).forEach((btn,i)=>{
    const c=caseList[i], rec=records.get(key(c.case_id));
    btn.setAttribute('aria-pressed',String(c===current));
    btn.lastChild.textContent=rec?(rec.passed?'✓':'!'):'';
  });
  $('download').disabled=!records.size;
  $('download').title=records.size?'이 창의 모든 세션 선택에서 검증한 '+records.size+'건을 저장합니다.':'검증 후 저장할 수 있습니다.';
}
function render(c){
  current=c;
  const a=c.labels, rec=records.get(key(c.case_id));
  say('title',a[0]);say('given',a[1]);say('rule',a[6]);
  say('sectionNo','CASE  /  '+two(caseList.indexOf(c)+1));
  say('match',c.case_id===route.recommended?Review.sessions[session.value][0]+' 추천':'합성 데이터');
  $('steps').replaceChildren(...[0,1].map(i=>{
    const step=node('div','');
    step.className='step';
    step.append(node('b','STEP '+two(i+1)),node('p',a[2+2*i]),node('strong','예상 · '+a[3+2*i]));
    if(rec) step.append(node('span','결과 · '+rec.labels[i]));
    return step;
  }));
  say('original',[c.title,c.given,...c.events,...c.expected,c.invariant].join('\n'));
  const pass=rec?.passed;
  $('verify').disabled=$('all').disabled=!route.canVerify;
  $('result').className=!route.canVerify?'blocked':rec?(pass?'ok':'blocked'):'';
  say('result',!route.canVerify?'실행이 보류됐습니다. 요청 종류를 합성 데이터 검증으로 변경하세요.':
    rec?(pass?'브라우저 검증 통과 · 두 단계가 모두 일치합니다.':'검증 실패 · 예상 결과와 다릅니다.'):'합성 입력을 계산하고 예상 결과와 대조합니다.');
  progress();
}
function routeSelection(){
  route=Review.select(session.value,intent.value);
  $('routes').classList.toggle('denied',!route.canVerify);
  say('route',route.title);say('reason',route.reason);
  render(caseList.find(c=>c.case_id===route.recommended)||caseList[0]);
}
function run(cases){
  if(!route.canVerify) return;
  for(const c of cases){
    const result=Review.verify(session.value,intent.value,c.case_id);
    if(result) records.set(key(c.case_id),{...result,checked_at:new Date().toISOString()});
  }
  render(current);
  if(cases.length===caseList.length){
    const passed=$('progress').value;
    say('result','브라우저 검증 '+passed+' / '+cases.length+'건 통과 · '+Review.sessions[session.value][0]+' 선택 기준');
    $('result').className=passed===cases.length?'ok':'blocked';
  }
}
$('verify').onclick=()=>run([current]);
$('all').onclick=()=>run(caseList);
$('download').onclick=()=>{
  if(!records.size)return;
  const report={schema:'softaccess.review.web.v1',scope:'browser-synthetic',providerRequests:0,checks:Array.from(records.values())};
  const url=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));
  const link=node('a','');
  link.href=url;link.download='softaccess-browser-checks.json';
  document.body.append(link);link.click();link.remove();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
};
for(const [id,[name]] of Object.entries(Review.sessions))session.add(new Option(name,id));
for(const [i,c] of caseList.entries()){
  const btn=node('button','');
  btn.append(node('i',two(i+1)),node('span',c.labels[0]),node('b',''));
  btn.onclick=()=>render(c);
  $('selector').append(btn);
}
session.onchange=intent.onchange=routeSelection;
routeSelection();
