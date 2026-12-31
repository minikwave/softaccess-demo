# SoftAccess · 통합 검토실 (Review Studio)

**합성 데이터만으로 브라우저에서 실행되는 검토 화면입니다.** 계정, 서버,
외부 모델, API, 결제 상태에 연결되지 않으며 요청을 보내지 않습니다.

- **라이브 데모:** https://minikwave.github.io/softaccess-demo/
- **런타임:** 최신 브라우저. 빌드 단계와 설치할 패키지가 없습니다.
- **언어:** 한국어 UI (`index.html`).

## 바로 열기

```bash
python3 -m http.server 8000   # 이 폴더에서 실행 후 http://localhost:8000
```

또는 `index.html`을 브라우저로 열면 됩니다. GitHub Pages는 `main` 브랜치
루트를 그대로 배포합니다.

## 세 가지 층에서의 위치

| 층 | 무엇을 결정하는가 | 공개 저장소 |
|---|---|---|
| 1 · **SoftAgent** | 의도 → 정책 → 승인 → 실행 → 검증. `UNKNOWN` / `HOLD`는 사람이 보고, 통과만 한 번 실행 | `softagent-examples`, `softagent-report-recovery` |
| 2 · **SoftLedger** | 한도, 예산 예약, 멱등 킬 스위치, 원장, 대사 — 그리고 중립 검증 코어 | `softledger-verify` |
| 3 · **PayChain v2** | 정산 레일과 표준 영수증 봉투(`x402 · MPP · A2A · UCP`). 그 위에 **SoftCard**(AI 에이전트용 법인카드)가 올라감 | `paychain-receipt-adapter` |

**SoftAccess**는 개발 세션에 맞는 검증을 고르고, 유료 폴백을 막는 브라우저
검토 화면입니다. 이 저장소는 그 화면의 공개 데모이며, 비공개 SoftAgent
엔진·SoftLedger 원장·키·고객 데이터와 연결되지 않습니다.

## 합성 검토 사례 5건

| 사례 (`case_id`) | 코드 | 확인하는 것 | 불변식 |
|---|---|---|---|
| `lookup_failure` | R-26AJ | 실패한 조회는 빈 결과가 아니다 | 완료된 조회만이 결과가 빈 집합임을 확정한다 |
| `delay` | R-9V5Q | 관측 마감 1ms 뒤 도착 | 늦게 도착한 값은 이미 공개된 스냅샷을 바꾸지 못한다 |
| `check_result` | R-K8M3 | 마지막 완료 검증 결과 보존 | 부분 쓰기는 마지막 검증 결과를 덮어쓰지 않는다 |
| `concurrent_reservation` | R-W2HU | 동시 예약이 하나의 한도 공유 | 확정된 몫 + 유효 예약은 공유 한도를 넘지 않는다 |
| `duplicate_refund` | R-4C7X | 부분 환불 재생 | 같은 환불을 다시 처리해도 누적 환불·잔액이 바뀌지 않는다 |

각 사례는 고정 이벤트에서 계산한 결과를 독립 오라클(`rules.js`)과 비교해
판정합니다. "5건 모두 검증"을 누르면 이 창의 기록에 5건이 누적됩니다.

## 화면이 하는 일

- **세션 유형 · 요청 종류 선택** — 개발 세션에 맞는 검증을 고릅니다.
  비공개 코드는 이 화면에서 받지 않고, 실패한 요청은 다른 공급자로 재시도하지
  않으며, 외부 AI 보조 검토는 로컬 도구에서 권한과 무료 전용 잔량을 확인한
  경우에만 진행합니다. **유료 폴백은 항상 꺼져 있습니다.**
- **합성 규칙 검증** — 5개 사례를 하나씩 또는 모두 계산하고, 통과 수를
  표시합니다.
- **검증 기록 저장** — 이 창의 기록을 `softaccess-browser-checks.json`으로
  내려받습니다(로컬에서만 생성, 새로고침하면 초기화).
- **브라우저 격리** — CSP `default-src 'none'`에 `connect-src 'none'`,
  `form-action 'none'`이라 네트워크 요청이나 폼 전송이 불가능합니다.

## 규칙이 따르는 표준

화면의 규칙은 `@softledgers/verify` 코어가 구현한 것과 같은 fail-closed 원칙을
브라우저에서 다시 계산한 것입니다(패키지를 불러오지는 않습니다).

| 사례 | 따르는 표준 / 모듈 |
|---|---|
| `lookup_failure` — 실패한 조회를 0건으로 세지 않음 | WIMSE receiver verdict(`wimse-receiver-verdict`): 증거 부재·미확인은 `NOT_EVALUABLE`, 통과도 거부도 아님 |
| `delay` — 관측 마감 경계 | block snapshot(`block-snapshot`): 한 판정은 한 `{blockNumber, blockHash, stateTime}`만 읽음 |
| `check_result` — 마지막 검증 결과 보존 | SoftLedger finality(`softledger-finality`): `INDETERMINATE`는 실패가 아님 |
| `concurrent_reservation` — 예약과 한도 | SoftLedger 한도·예산 예약(비공개 엔진): 확정된 몫과 유효 예약의 합이 한도를 넘지 않음 |
| `duplicate_refund` — 재생해도 한 번만 | WIMSE attempt receipts(`wimse-attempt`): 하나의 시도, 하나의 사용, 하나의 효과 |

## 파일

| 파일 | 역할 |
|---|---|
| `index.html` | 검토실 화면과 CSP 메타 태그 |
| `tokens.css`, `review.css` | 색·타이포그래피 토큰과 레이아웃 |
| `cases.js` | 합성 사례 5건과 한국어 라벨 |
| `rules.js` | 브라우저 전용 정책 선택과 사례별 계산·오라클 |
| `review.js` | 화면 렌더링과 기록 저장 |
| `logo.svg` | 로고 |
| `fonts/` | Pretendard 서브셋(로컬 번들). `fonts/OFL.txt` 참고 |

## 경계와 라이선스

- 계정, API 접근, 데이터 수집이 없습니다. 입력은 화면 안의 선택뿐이고 서버로
  나가지 않습니다.
- 이 저장소의 자체 코드에는 아직 라이선스 파일이 없습니다 — 재사용 조건은
  관리자의 라이선스 결정을 기다립니다.
- 번들된 Pretendard 글꼴은 SIL Open Font License 1.1을 따릅니다
  (`fonts/OFL.txt`, Reserved Font Name "Pretendard").
