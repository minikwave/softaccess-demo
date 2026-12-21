// Synthetic snapshots only. See refresh.mjs.
const REVIEW_CASES = [
  {
    "case_id": "lookup_failure",
    "title": "A failed lookup is not an empty result",
    "given": "The counter can show a number or an unknown state.",
    "events": [
      "A complete response contains zero rows.",
      "A new request times out before returning any rows."
    ],
    "expected": [
      "Display 0 for the first response.",
      "Show unknown for the failed request."
    ],
    "invariant": "Only a completed lookup can establish that a result set is empty.",
    "review_code": "R-26AJ",
    "labels": [
      "조회 결과와 오류",
      "조회 건수는 응답이 완료됐을 때만 확정할 수 있습니다.",
      "정상 응답에 데이터가 없습니다.",
      "0건으로 표시",
      "두 번째 요청이 시간 초과됩니다.",
      "알 수 없음으로 표시",
      "오류가 난 조회를 0건으로 집계하지 않습니다."
    ]
  },
  {
    "case_id": "delay",
    "title": "One millisecond past the observation boundary",
    "given": "A snapshot at 60,000 ms includes only events received at or before that instant.",
    "events": [
      "Event A arrives at 60,000 ms.",
      "Event B arrives at 60,001 ms."
    ],
    "expected": [
      "Include A in this snapshot.",
      "Keep B for a later snapshot."
    ],
    "invariant": "A late arrival cannot change an already published snapshot.",
    "review_code": "R-9V5Q",
    "labels": [
      "관측 마감 시각",
      "60,000ms가 기준입니다. 해당 시각까지 받은 항목만 반영합니다.",
      "A가 60,000ms에 도착합니다.",
      "현재 집계에 포함",
      "B가 60,001ms에 도착합니다.",
      "다음 집계까지 보류",
      "늦게 도착한 자료로 이미 공개한 결과를 바꾸지 않습니다."
    ]
  },
  {
    "case_id": "check_result",
    "title": "Keep the last complete verification result",
    "given": "The latest complete result is A.",
    "events": [
      "Writing replacement B stops before validation completes.",
      "Replacement C passes validation and commits."
    ],
    "expected": [
      "Keep showing A after the interruption.",
      "Show C after the commit."
    ],
    "invariant": "A partial write never replaces the last verified result.",
    "review_code": "R-K8M3",
    "labels": [
      "검증 결과 보존",
      "마지막으로 검증을 마친 결과는 A입니다.",
      "B를 저장하던 중 검증이 중단됩니다.",
      "A 유지",
      "C가 검증을 통과하고 저장됩니다.",
      "C로 갱신",
      "검증과 저장이 모두 끝나야 이전 결과를 교체합니다."
    ]
  },
  {
    "case_id": "concurrent_reservation",
    "title": "Concurrent holds share a single allowance",
    "given": "Two workers share 100 fictional units. Neither has spent anything yet.",
    "events": [
      "Worker A reserves 70 units.",
      "Before A settles, worker B requests another 40 units."
    ],
    "expected": [
      "A holds 70 units and 30 remain available.",
      "Reject B and retain the existing hold."
    ],
    "invariant": "Committed units plus active holds cannot exceed the shared allowance.",
    "review_code": "R-W2HU",
    "labels": [
      "동시 예약과 한도",
      "두 에이전트가 가상 잔액 100을 공유합니다.",
      "A가 먼저 70을 예약합니다.",
      "예약 70 · 가용 30",
      "A의 정산 전에 B가 40을 요청합니다.",
      "B 거절 · 가용 30 유지",
      "확정 지출과 예약의 합이 공용 한도를 넘지 않아야 합니다."
    ]
  },
  {
    "case_id": "duplicate_refund",
    "title": "Replay a partial refund without returning units twice",
    "given": "A synthetic receipt covers 80 fictional units.",
    "events": [
      "A refund of 30 units commits, but its response is lost.",
      "The same operation arrives again with identical terms."
    ],
    "expected": [
      "The original operation returns 30 units.",
      "Return the original result. Exactly 50 units remain refundable."
    ],
    "invariant": "Replaying one refund must leave both the cumulative refund and remaining amount unchanged.",
    "review_code": "R-4C7X",
    "labels": [
      "중복 환불 방지",
      "가상 영수증의 결제액은 80입니다.",
      "30을 환불했지만 응답이 끊깁니다.",
      "누적 환불 30 · 남은 한도 50",
      "같은 요청 번호로 다시 30을 요청합니다.",
      "기존 결과 반환 · 남은 한도 50",
      "한 번 처리한 환불 요청을 다시 차감하지 않습니다."
    ]
  }
];
if(typeof module !== 'undefined') module.exports = REVIEW_CASES;
