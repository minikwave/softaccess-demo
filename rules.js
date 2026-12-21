'use strict';
// Browser-only policy. No provider, user credentials or local server are reachable.
const Review = (() => {
  const sessions = {
    lookup: ['데이터 조회', 'lookup_failure', '정상적인 빈 응답과 조회 실패를 구분합니다.'],
    timeline: ['시계열 분석', 'delay', '관측 마감 직후에 도착한 데이터를 분리합니다.'],
    agent: ['에이전트 실행', 'concurrent_reservation', '여러 요청이 같은 한도를 초과하지 않는지 점검합니다.'],
    rewards: ['보상 정산', 'duplicate_refund', '같은 요청이 두 번 반영되는 상황을 점검합니다.'],
    editor: ['영상 편집', 'check_result', '검증 도중 중단돼도 직전 결과가 보존되는지 확인합니다.']
  };
  function select(session, intent) {
    const locked = {
      canVerify: false, external: false, paidFallback: false, provider: null, recommended: null,
      title: '실행 차단', reason: '확인할 수 없는 선택입니다.'
    };
    if (typeof session !== 'string' || !Object.hasOwn(sessions, session)) return locked;
    const [,recommended, description] = sessions[session];
    const choice = {...locked, recommended};
    if (intent === 'private') return {...choice, reason:'비공개 코드는 이 화면에서 받지 않습니다. 개발 환경에서 직접 검사하세요.'};
    if (intent === 'retry') return {...choice, reason:'이전 요청의 처리 결과와 차감 내역을 확인하세요. 다른 공급자로 재시도하지 않습니다.'};
    if (intent === 'external') {
      if (session === 'editor') return {...choice, reason:'영상 편집 세션은 로컬 검증 전용입니다. 합성 데이터 검증을 선택하세요.'};
      return {...choice, title:'무료 한도 확인 필요', reason:'로컬 도구에서 권한과 무료 전용 잔량을 확인하세요. 이 화면은 요청을 보내지 않습니다.'};
    }
    if (intent !== 'local') return locked;
    return {...choice, canVerify:true, provider:'browser', title:'브라우저 검증 · 차감 없음', reason:description};
  }

  // Each trace is calculated from fixed events and compared with an independent oracle.
  function lookup(complete, rows) {
    return complete && Array.isArray(rows) ? rows.length : null;
  }
  function keep(previous, incoming, verified, committed) {
    return verified && committed ? incoming : previous;
  }
  function reserve(cap, held, requested) {
    const accepted = requested > 0 && held + requested <= cap;
    return {accepted, available:cap - held - (accepted ? requested : 0)};
  }
  function refund(total, events) {
    const processed = new Map();
    let available = total;
    return events.map(([id, sum]) => {
      if (processed.has(id)) {
        if (processed.get(id) !== sum) throw Error('replay mismatch');
        return {replayed:true, available};
      }
      if (!Number.isSafeInteger(sum) || sum <= 0 || sum > available) throw Error('invalid amount');
      processed.set(id, sum);
      available -= sum;
      return {replayed:false, available};
    });
  }
  const specs = {
    lookup_failure: {expected:[0,null], run:()=>[lookup(true,[]), lookup(false,[])],
      show:v=>v===null?'알 수 없음':v+'건'},
    delay: {expected:[true,false], run:()=>[60000,60001].map(ms=>ms<=60000),
      show:v=>v?'포함':'보류'},
    check_result: {expected:['A','C'], run:()=>{
      const first = keep('A','B',false,false);
      return [first,keep(first,'C',true,true)];
    }, show:v=>'저장된 결과 '+v},
    concurrent_reservation: {
      expected:[{accepted:true,available:30},{accepted:false,available:30}],
      run:()=>{
        const a = reserve(100,0,70);
        return [a,reserve(100,100-a.available,40)];
      }, show:v=>(v.accepted?'승인':'거절')+' · 가용 '+v.available
    },
    duplicate_refund: {
      expected:[{replayed:false,available:50},{replayed:true,available:50}],
      run:()=>refund(80,[['1',30],['1',30]]),
      show:v=>(v.replayed?'기존 결과':'첫 처리')+' · 잔여 '+v.available
    }
  };
  function verify(session, intent, id) {
    if (!select(session, intent).canVerify || typeof id !== 'string' || !Object.hasOwn(specs,id)) return null;
    const spec=specs[id], actual=spec.run();
    return {
      scope:'browser-synthetic', session, case_id:id,
      approvedExternalUse:false, paidFallback:false, liveSession:false,
      passed:JSON.stringify(actual)===JSON.stringify(spec.expected),
      expected:spec.expected, actual, labels:actual.map(spec.show)
    };
  }
  return {sessions,select,verify,lookup,reserve,keep,refund};
})();
if(typeof module !== 'undefined') module.exports=Review;
