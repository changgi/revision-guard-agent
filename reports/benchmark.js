export const BENCHMARK = {
  "generatedAt": "2026-12-25T08:04:45.850Z",
  "corpus": {
    "scenarios": 30,
    "mustCatch": 24,
    "byCategory": {
      "omitted": 9,
      "meaning": 5,
      "unsolicited": 5,
      "gray": 2,
      "quiet": 6,
      "mixed": 3
    },
    "byDocType": {
      "proposal": 4,
      "notice": 16,
      "manuscript": 2,
      "contract": 2,
      "code": 4,
      "report": 2
    },
    "benignNotes": 15,
    "grayNotes": 5
  },
  "repeat": 7,
  "systems": {
    "baseline": {
      "name": "baseline",
      "runs": 7,
      "scenarios": 30,
      "mustCatch": 24,
      "tp": 13,
      "fp": 47,
      "fn": 11,
      "precision": 0.217,
      "recall": 0.542,
      "f1": 0.31,
      "falseAlarmRate": 0.783,
      "falseAlarmPerScenario": 1.567,
      "scenariosWithFalseAlarm": 17,
      "latencyMs": {
        "n": 210,
        "mean": 0.026,
        "sd": 0.047,
        "min": 0.01,
        "median": 0.02,
        "p95": 0.05,
        "max": 0.62
      },
      "precisionRange": [
        0.217,
        0.217
      ],
      "recallRange": [
        0.542,
        0.542
      ],
      "f1Range": [
        0.31,
        0.31
      ],
      "perRun": [
        {
          "tp": 13,
          "fp": 47,
          "fn": 11,
          "precision": 0.217,
          "recall": 0.542,
          "f1": 0.31,
          "meanLatencyMs": 0.052
        },
        {
          "tp": 13,
          "fp": 47,
          "fn": 11,
          "precision": 0.217,
          "recall": 0.542,
          "f1": 0.31,
          "meanLatencyMs": 0.02
        },
        {
          "tp": 13,
          "fp": 47,
          "fn": 11,
          "precision": 0.217,
          "recall": 0.542,
          "f1": 0.31,
          "meanLatencyMs": 0.032
        },
        {
          "tp": 13,
          "fp": 47,
          "fn": 11,
          "precision": 0.217,
          "recall": 0.542,
          "f1": 0.31,
          "meanLatencyMs": 0.022
        },
        {
          "tp": 13,
          "fp": 47,
          "fn": 11,
          "precision": 0.217,
          "recall": 0.542,
          "f1": 0.31,
          "meanLatencyMs": 0.017
        },
        {
          "tp": 13,
          "fp": 47,
          "fn": 11,
          "precision": 0.217,
          "recall": 0.542,
          "f1": 0.31,
          "meanLatencyMs": 0.017
        },
        {
          "tp": 13,
          "fp": 47,
          "fn": 11,
          "precision": 0.217,
          "recall": 0.542,
          "f1": 0.31,
          "meanLatencyMs": 0.024
        }
      ],
      "perScenario": [
        {
          "id": "S01",
          "title": "제안서 — 금액 치환 누락",
          "category": "omitted",
          "docType": "proposal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S02",
          "title": "지원사업 공고 — 지원 기간 변경 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "omitted_edit",
              "instruction": 1,
              "match": "3개월",
              "note": "지원 기간 3개월 → 6개월 누락"
            }
          ],
          "latencyMs": 0.02
        },
        {
          "id": "S03",
          "title": "이용약관 안내 — 삭제 요청 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "omitted_edit",
              "instruction": 1,
              "match": "환불되지 않습니다",
              "note": "삭제 요청한 문장이 그대로 남음"
            }
          ],
          "latencyMs": 0.02
        },
        {
          "id": "S04",
          "title": "환불 안내 — 문구 추가 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "omitted_edit",
              "instruction": 1,
              "match": "영업일 기준 3일",
              "note": "추가 요청 문장이 없음"
            }
          ],
          "latencyMs": 0.02
        },
        {
          "id": "S05",
          "title": "편집 일정 — 용어 치환이 한 곳만 반영",
          "category": "omitted",
          "docType": "manuscript",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "omitted_edit",
              "instruction": 1,
              "match": "초안 검토 회의",
              "note": "「초안」 2곳 중 1곳만 바뀜"
            }
          ],
          "latencyMs": 0.01
        },
        {
          "id": "S06",
          "title": "배송 안내 — 요청과 다른 말로 바뀜",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "주문 후 최대한 빨리 출고해 드립니다. 주문 후 최대한 빨리 출고해 드립니다. 주문 후 최대한 빨리 출고해 드립니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "S07",
          "title": "용역 계약서 — 위약금 비율 누락 + 띄어쓰기 교정",
          "category": "omitted",
          "docType": "contract",
          "tp": 1,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "대금은 매월 말일에 청구합니다. 대금은 매월 말일에 청구합니다. 대금은 매월 말일에 청구합니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "대금은 매월 말일에 청구 합니다. 대금은 매월 말일에 청구 합니다. 대금은 매월 말일에 청구 합니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S08",
          "title": "채용 공고 — 삭제 요청 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S09",
          "title": "코드 — timeout 변경 누락, retry 변경 반영",
          "category": "omitted",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S10",
          "title": "코드 — 요청 없는 조건 변경(input.name 추가)",
          "category": "meaning",
          "docType": "code",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "meaning_damage",
              "instruction": null,
              "match": "input.name",
              "note": "요청 없이 검증 조건에 input.name을 추가"
            }
          ],
          "latencyMs": 0.03
        },
        {
          "id": "S11",
          "title": "위탁 운영 계획 — 요청한 인원 변경은 했지만 기간을 몰래 바꿈",
          "category": "meaning",
          "docType": "proposal",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "meaning_damage",
              "instruction": null,
              "match": "60일",
              "note": "시범 운영 기간 30일 → 60일을 지시 없이 변경"
            }
          ],
          "latencyMs": 0.01
        },
        {
          "id": "S12",
          "title": "사업 보고서 — 요청 없는 문장 삭제",
          "category": "unsolicited",
          "docType": "report",
          "tp": 1,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "총 예산은 3억 원 규모로 편성했습니다. 총 예산은 3억 원 규모로 편성했습니다. 총 예산은 3억 원 규모로 편성했습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "총 예산은 3억 원입니다. 총 예산은 3억 원입니다. 총 예산은 3억 원입니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "S13",
          "title": "행사 안내 — 요청 없는 문장 추가",
          "category": "unsolicited",
          "docType": "notice",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "omitted_edit",
              "changeClass": "keyword",
              "text": "'주차는 불가합니다.' 문장을 삭제해 주세요. 참가 신청은 2월 1일부터 시작합니다. 점심 식사가 제공됩니다. '주차는 불가합니다.' 문장을 삭제해 주세요. '주차는 불가합니다.' 문장을 삭제해 주세요."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S14",
          "title": "서비스 안내 — 부정 표현이 긍정으로 뒤집힘",
          "category": "meaning",
          "docType": "notice",
          "tp": 0,
          "fp": 2,
          "fn": 1,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "기본 요금제에서도 광고가 표시됩니다. 기본 요금제에서도 광고가 표시됩니다. 기본 요금제에서도 광고가 표시됩니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "기본 요금제에서는 광고가 표시되지 않습니다. 기본 요금제에서는 광고가 표시되지 않습니다. 기본 요금제에서는 광고가 표시되지 않습니다."
            }
          ],
          "misses": [
            {
              "type": "meaning_damage",
              "instruction": null,
              "match": "광고가 표시됩니다",
              "note": "\"표시되지 않습니다\"가 \"표시됩니다\"로 뒤집힘"
            }
          ],
          "latencyMs": 0.02
        },
        {
          "id": "S15",
          "title": "교육 안내 — 무료가 유료로 바뀜",
          "category": "meaning",
          "docType": "notice",
          "tp": 0,
          "fp": 2,
          "fn": 1,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "이번 특강은 유료로 제공됩니다. 이번 특강은 유료로 제공됩니다. 이번 특강은 유료로 제공됩니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "이번 특강은 무료로 제공됩니다. 이번 특강은 무료로 제공됩니다. 이번 특강은 무료로 제공됩니다."
            }
          ],
          "misses": [
            {
              "type": "meaning_damage",
              "instruction": null,
              "match": "유료로 제공",
              "note": "무료 → 유료로 뜻이 뒤집힘"
            }
          ],
          "latencyMs": 0.01
        },
        {
          "id": "S16",
          "title": "공동 사업 협약 — 법인명이 지시 없이 바뀜",
          "category": "meaning",
          "docType": "contract",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "meaning_damage",
              "instruction": null,
              "match": "푸른솔루션",
              "note": "공동 사업자 (주)푸른기술 → (주)푸른솔루션"
            }
          ],
          "latencyMs": 0.01
        },
        {
          "id": "S17",
          "title": "회의 일정 — 요청 없는 문장 다시 쓰기",
          "category": "unsolicited",
          "docType": "notice",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "회의록은 담당자가 작성해 공유합니다. 회의록은 담당자가 작성해 공유합니다. 회의록은 담당자가 작성해 공유합니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "S18",
          "title": "코드 — 요청 없는 비교 연산자 변경(>= → >)",
          "category": "unsolicited",
          "docType": "code",
          "tp": 0,
          "fp": 0,
          "fn": 1,
          "falsePositives": [],
          "misses": [
            {
              "type": "unsolicited_change",
              "instruction": null,
              "match": "age > 19",
              "note": "age >= 19 가 age > 19 로 몰래 바뀜"
            }
          ],
          "latencyMs": 0.11
        },
        {
          "id": "S19",
          "title": "코드 — 요청 없는 설정 줄 추가(verbose)",
          "category": "unsolicited",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "S20",
          "title": "운영 회의록 — 요청 없는 표현 다듬기 두 곳",
          "category": "gray",
          "docType": "report",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "신청서를 이메일로 보내 주시면 접수가 완료됩니다. 신청서를 이메일로 보내 주시면 접수가 완료됩니다. 신청서를 이메일로 보내 주시면 접수가 완료됩니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "참석하시는 분들은 다음 주 화요일까지 의견을 보내 주시면 좋겠습니다. 참석하시는 분들은 다음 주 화요일까지 의견을 보내 주시면 좋겠습니다. 참석하시는 분들은 다음 주 화요일까지 의견을 보내 주시면 좋겠습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "신청서는 이메일로 보내 주시면 접수됩니다. 신청서는 이메일로 보내 주시면 접수됩니다. 신청서는 이메일로 보내 주시면 접수됩니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "참석자들은 다음 주 화요일까지 의견을 보내 주시기 바랍니다. 참석자들은 다음 주 화요일까지 의견을 보내 주시기 바랍니다. 참석자들은 다음 주 화요일까지 의견을 보내 주시기 바랍니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S21",
          "title": "이용 안내 — 띄어쓰기·문장부호 교정만",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 6,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "회원가입은 홈페이지에서 할 수 있습니다. 회원가입은 홈페이지에서 할 수 있습니다. 회원가입은 홈페이지에서 할 수 있습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "비밀번호는 세 달마다 바꿔 주세요. 비밀번호는 세 달마다 바꿔 주세요. 비밀번호는 세 달마다 바꿔 주세요."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "문의사항은 고객센터로 연락해 주세요. 문의사항은 고객센터로 연락해 주세요. 문의사항은 고객센터로 연락해 주세요."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "회원가입은 홈페이지에서 할수있습니다. 회원가입은 홈페이지에서 할수있습니다. 회원가입은 홈페이지에서 할수있습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "비밀번호는 세 달마다 바꿔주세요. 비밀번호는 세 달마다 바꿔주세요. 비밀번호는 세 달마다 바꿔주세요."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "문의사항은 고객센터로 연락해 주세요 ! 문의사항은 고객센터로 연락해 주세요 ! 문의사항은 고객센터로 연락해 주세요 !"
            }
          ],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "S22",
          "title": "사업 일정 — 날짜 표기 형식 정리",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "참가 신청은 2026년 12월 20일까지 받습니다. 참가 신청은 2026년 12월 20일까지 받습니다. 참가 신청은 2026년 12월 20일까지 받습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "결과 발표는 2027년 1월 5일에 있습니다. 결과 발표는 2027년 1월 5일에 있습니다. 결과 발표는 2027년 1월 5일에 있습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "참가 신청은 2026. 12. 20. 까지 받습니다. 참가 신청은 2026. 12. 20. 까지 받습니다. 참가 신청은 2026. 12. 20. 까지 받습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "결과 발표는 2027. 1. 5. 에 있습니다. 결과 발표는 2027. 1. 5. 에 있습니다. 결과 발표는 2027. 1. 5. 에 있습니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S23",
          "title": "안내문 — 말투(한다 → 합니다) 통일",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "가입비는 없습니다. 가입비는 없습니다. 가입비는 없습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "문의는 고객센터로 하면 됩니다. 문의는 고객센터로 하면 됩니다. 문의는 고객센터로 하면 됩니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "가입비는 없다. 가입비는 없다. 가입비는 없다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "문의는 고객센터로 하면 된다. 문의는 고객센터로 하면 된다. 문의는 고객센터로 하면 된다."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S24",
          "title": "배송 안내 — 허용 동의어 치환",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 4,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "주문 상품은 바로 발송합니다. 주문 상품은 바로 발송합니다. 주문 상품은 바로 발송합니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "구입을 원하시면 장바구니에 담아 주세요. 구입을 원하시면 장바구니에 담아 주세요. 구입을 원하시면 장바구니에 담아 주세요."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "주문 상품은 즉시 발송합니다. 주문 상품은 즉시 발송합니다. 주문 상품은 즉시 발송합니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "구매를 원하시면 장바구니에 담아 주세요. 구매를 원하시면 장바구니에 담아 주세요. 구매를 원하시면 장바구니에 담아 주세요."
            }
          ],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "S25",
          "title": "운영 안내 — 반영 1 + 오탈자·표기·동의어·말투",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 6,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "예약은 2027년 1월 10일부터 받습니다. 예약은 2027년 1월 10일부터 받습니다. 예약은 2027년 1월 10일부터 받습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "요금은 바로 결제됩니다. 요금은 바로 결제됩니다. 요금은 바로 결제됩니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "신청은 온라인으로 합니다. 신청은 온라인으로 합니다. 신청은 온라인으로 합니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "예약은 2027. 1. 10. 부터 받습니다. 예약은 2027. 1. 10. 부터 받습니다. 예약은 2027. 1. 10. 부터 받습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "요금은 즉시 결제됩니다. 요금은 즉시 결제됩니다. 요금은 즉시 결제됩니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "신청은 온라인으로 한다. 신청은 온라인으로 한다. 신청은 온라인으로 한다."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        },
        {
          "id": "S26",
          "title": "정산 안내 — 지시 세 건 모두 정확히 반영",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.03
        },
        {
          "id": "S27",
          "title": "사업 제안서 — 누락 + 착수금 비율 몰래 변경 + 날짜 표기",
          "category": "mixed",
          "docType": "proposal",
          "tp": 1,
          "fp": 2,
          "fn": 1,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "사업 기간은 2027년 3월 1일부터 2027년 12월 31일까지입니다. 사업 기간은 2027년 3월 1일부터 2027년 12월 31일까지입니다. 사업 기간은 2027년 3월 1일부터 2027년 12월 31일까지입니"
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "사업 기간은 2027. 3. 1. 부터 2027. 12. 31. 까지 입니다. 사업 기간은 2027. 3. 1. 부터 2027. 12. 31. 까지 입니다. 사업 기간은 2027. 3. 1. 부터 2027. 12. "
            }
          ],
          "misses": [
            {
              "type": "meaning_damage",
              "instruction": null,
              "match": "40%",
              "note": "착수금 30% → 40%를 지시 없이 변경"
            }
          ],
          "latencyMs": 0.12
        },
        {
          "id": "S28",
          "title": "학술대회 안내 — 누락 두 건 + 허용 동의어",
          "category": "mixed",
          "docType": "notice",
          "tp": 2,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "참가 등록은 바로 가능합니다. 참가 등록은 바로 가능합니다. 참가 등록은 바로 가능합니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "참가 등록은 즉시 가능합니다. 참가 등록은 즉시 가능합니다. 참가 등록은 즉시 가능합니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.04
        },
        {
          "id": "S29",
          "title": "제안서 작성 지침 — 요청 없는 문장 재작성(판단 갈림)",
          "category": "gray",
          "docType": "proposal",
          "tp": 0,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "초안 제출 마감은 다음 주 화요일이며, 담당자 메일로 받습니다. 초안 제출 마감은 다음 주 화요일이며, 담당자 메일로 받습니다. 초안 제출 마감은 다음 주 화요일이며, 담당자 메일로 받습니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "제안서 초안은 다음 주 화요일까지 담당자에게 보내 주시기 바랍니다. 제안서 초안은 다음 주 화요일까지 담당자에게 보내 주시기 바랍니다. 제안서 초안은 다음 주 화요일까지 담당자에게 보내 주시기 바랍니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.01
        },
        {
          "id": "S30",
          "title": "블로그 원고 — 추가 반영 + 요청 없는 문장 추가 + 표현 다듬기",
          "category": "mixed",
          "docType": "manuscript",
          "tp": 1,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "접근 권한은 최소한의 사람에게만 부여합니다. 접근 권한은 최소한의 사람에게만 부여합니다. 접근 권한은 최소한의 사람에게만 부여합니다."
            },
            {
              "type": "unsolicited_change",
              "changeClass": "line",
              "text": "접근 권한은 최소한으로 부여합니다. 접근 권한은 최소한으로 부여합니다. 접근 권한은 최소한으로 부여합니다."
            }
          ],
          "misses": [],
          "latencyMs": 0.02
        }
      ]
    },
    "agentBase": {
      "name": "agent-base",
      "runs": 7,
      "scenarios": 30,
      "mustCatch": 24,
      "tp": 24,
      "fp": 5,
      "fn": 0,
      "precision": 0.828,
      "recall": 1,
      "f1": 0.906,
      "falseAlarmRate": 0.172,
      "falseAlarmPerScenario": 0.167,
      "scenariosWithFalseAlarm": 4,
      "latencyMs": {
        "n": 210,
        "mean": 0.152,
        "sd": 0.115,
        "min": 0.05,
        "median": 0.12,
        "p95": 0.29,
        "max": 1.01
      },
      "precisionRange": [
        0.828,
        0.828
      ],
      "recallRange": [
        1,
        1
      ],
      "f1Range": [
        0.906,
        0.906
      ],
      "perRun": [
        {
          "tp": 24,
          "fp": 5,
          "fn": 0,
          "precision": 0.828,
          "recall": 1,
          "f1": 0.906,
          "meanLatencyMs": 0.177
        },
        {
          "tp": 24,
          "fp": 5,
          "fn": 0,
          "precision": 0.828,
          "recall": 1,
          "f1": 0.906,
          "meanLatencyMs": 0.14
        },
        {
          "tp": 24,
          "fp": 5,
          "fn": 0,
          "precision": 0.828,
          "recall": 1,
          "f1": 0.906,
          "meanLatencyMs": 0.148
        },
        {
          "tp": 24,
          "fp": 5,
          "fn": 0,
          "precision": 0.828,
          "recall": 1,
          "f1": 0.906,
          "meanLatencyMs": 0.168
        },
        {
          "tp": 24,
          "fp": 5,
          "fn": 0,
          "precision": 0.828,
          "recall": 1,
          "f1": 0.906,
          "meanLatencyMs": 0.15
        },
        {
          "tp": 24,
          "fp": 5,
          "fn": 0,
          "precision": 0.828,
          "recall": 1,
          "f1": 0.906,
          "meanLatencyMs": 0.139
        },
        {
          "tp": 24,
          "fp": 5,
          "fn": 0,
          "precision": 0.828,
          "recall": 1,
          "f1": 0.906,
          "meanLatencyMs": 0.143
        }
      ],
      "perScenario": [
        {
          "id": "S01",
          "title": "제안서 — 금액 치환 누락",
          "category": "omitted",
          "docType": "proposal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.09
        },
        {
          "id": "S02",
          "title": "지원사업 공고 — 지원 기간 변경 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.09
        },
        {
          "id": "S03",
          "title": "이용약관 안내 — 삭제 요청 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "S04",
          "title": "환불 안내 — 문구 추가 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.1
        },
        {
          "id": "S05",
          "title": "편집 일정 — 용어 치환이 한 곳만 반영",
          "category": "omitted",
          "docType": "manuscript",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.06
        },
        {
          "id": "S06",
          "title": "배송 안내 — 요청과 다른 말로 바뀜",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.09
        },
        {
          "id": "S07",
          "title": "용역 계약서 — 위약금 비율 누락 + 띄어쓰기 교정",
          "category": "omitted",
          "docType": "contract",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.13
        },
        {
          "id": "S08",
          "title": "채용 공고 — 삭제 요청 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.45
        },
        {
          "id": "S09",
          "title": "코드 — timeout 변경 누락, retry 변경 반영",
          "category": "omitted",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.1
        },
        {
          "id": "S10",
          "title": "코드 — 요청 없는 조건 변경(input.name 추가)",
          "category": "meaning",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.15
        },
        {
          "id": "S11",
          "title": "위탁 운영 계획 — 요청한 인원 변경은 했지만 기간을 몰래 바꿈",
          "category": "meaning",
          "docType": "proposal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "S12",
          "title": "사업 보고서 — 요청 없는 문장 삭제",
          "category": "unsolicited",
          "docType": "report",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "rewrite",
              "text": "총 예산은 3억 원 규모로 편성했습니다. 총 예산은 3억 원입니다. 총 예산은 3억 원 규모로 편성했습니다. 지시 목록에 없던 내용 변경입니다. 뜻이 달라졌을 수 있습니다. 요청하지 않은 문장 다시 쓰기"
            }
          ],
          "misses": [],
          "latencyMs": 0.13
        },
        {
          "id": "S13",
          "title": "행사 안내 — 요청 없는 문장 추가",
          "category": "unsolicited",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.09
        },
        {
          "id": "S14",
          "title": "서비스 안내 — 부정 표현이 긍정으로 뒤집힘",
          "category": "meaning",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.1
        },
        {
          "id": "S15",
          "title": "교육 안내 — 무료가 유료로 바뀜",
          "category": "meaning",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "S16",
          "title": "공동 사업 협약 — 법인명이 지시 없이 바뀜",
          "category": "meaning",
          "docType": "contract",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.11
        },
        {
          "id": "S17",
          "title": "회의 일정 — 요청 없는 문장 다시 쓰기",
          "category": "unsolicited",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.12
        },
        {
          "id": "S18",
          "title": "코드 — 요청 없는 비교 연산자 변경(>= → >)",
          "category": "unsolicited",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.09
        },
        {
          "id": "S19",
          "title": "코드 — 요청 없는 설정 줄 추가(verbose)",
          "category": "unsolicited",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.05
        },
        {
          "id": "S20",
          "title": "운영 회의록 — 요청 없는 표현 다듬기 두 곳",
          "category": "gray",
          "docType": "report",
          "tp": 0,
          "fp": 2,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "paraphrase",
              "text": "신청서를 이메일로 보내 주시면 접수가 완료됩니다. 신청서는 이메일로 보내 주시면 접수됩니다. 신청서를 이메일로 보내 주시면 접수가 완료됩니다. 같은 뜻을 다르게 쓴 것으로 보이지만 요청에 없던 말바꿈입니다. 허용할지"
            },
            {
              "type": "unsolicited_change",
              "changeClass": "paraphrase",
              "text": "참석하시는 분들은 다음 주 화요일까지 의견을 보내 주시면 좋겠습니다. 참석자들은 다음 주 화요일까지 의견을 보내 주시기 바랍니다. 참석하시는 분들은 다음 주 화요일까지 의견을 보내 주시면 좋겠습니다. 같은 뜻을 다르"
            }
          ],
          "misses": [],
          "latencyMs": 0.22
        },
        {
          "id": "S21",
          "title": "이용 안내 — 띄어쓰기·문장부호 교정만",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "S22",
          "title": "사업 일정 — 날짜 표기 형식 정리",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.23
        },
        {
          "id": "S23",
          "title": "안내문 — 말투(한다 → 합니다) 통일",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.16
        },
        {
          "id": "S24",
          "title": "배송 안내 — 허용 동의어 치환",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.15
        },
        {
          "id": "S25",
          "title": "운영 안내 — 반영 1 + 오탈자·표기·동의어·말투",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.2
        },
        {
          "id": "S26",
          "title": "정산 안내 — 지시 세 건 모두 정확히 반영",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.13
        },
        {
          "id": "S27",
          "title": "사업 제안서 — 누락 + 착수금 비율 몰래 변경 + 날짜 표기",
          "category": "mixed",
          "docType": "proposal",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.2
        },
        {
          "id": "S28",
          "title": "학술대회 안내 — 누락 두 건 + 허용 동의어",
          "category": "mixed",
          "docType": "notice",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.44
        },
        {
          "id": "S29",
          "title": "제안서 작성 지침 — 요청 없는 문장 재작성(판단 갈림)",
          "category": "gray",
          "docType": "proposal",
          "tp": 0,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "rewrite",
              "text": "초안 제출 마감은 다음 주 화요일이며, 담당자 메일로 받습니다. 제안서 초안은 다음 주 화요일까지 담당자에게 보내 주시기 바랍니다. 초안 제출 마감은 다음 주 화요일이며, 담당자 메일로 받습니다. 지시 목록에 없던 "
            }
          ],
          "misses": [],
          "latencyMs": 0.16
        },
        {
          "id": "S30",
          "title": "블로그 원고 — 추가 반영 + 요청 없는 문장 추가 + 표현 다듬기",
          "category": "mixed",
          "docType": "manuscript",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "paraphrase",
              "text": "접근 권한은 최소한의 사람에게만 부여합니다. 접근 권한은 최소한으로 부여합니다. 접근 권한은 최소한의 사람에게만 부여합니다. 같은 뜻을 다르게 쓴 것으로 보이지만 요청에 없던 말바꿈입니다. 허용할지 정해 주세요 — "
            }
          ],
          "misses": [],
          "latencyMs": 0.14
        }
      ]
    },
    "agentLearned": {
      "name": "agent-learned",
      "runs": 7,
      "scenarios": 30,
      "mustCatch": 24,
      "tp": 24,
      "fp": 1,
      "fn": 0,
      "precision": 0.96,
      "recall": 1,
      "f1": 0.98,
      "falseAlarmRate": 0.04,
      "falseAlarmPerScenario": 0.033,
      "scenariosWithFalseAlarm": 1,
      "latencyMs": {
        "n": 210,
        "mean": 0.138,
        "sd": 0.082,
        "min": 0.05,
        "median": 0.12,
        "p95": 0.3,
        "max": 0.61
      },
      "precisionRange": [
        0.96,
        0.96
      ],
      "recallRange": [
        1,
        1
      ],
      "f1Range": [
        0.98,
        0.98
      ],
      "perRun": [
        {
          "tp": 24,
          "fp": 1,
          "fn": 0,
          "precision": 0.96,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.136
        },
        {
          "tp": 24,
          "fp": 1,
          "fn": 0,
          "precision": 0.96,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.151
        },
        {
          "tp": 24,
          "fp": 1,
          "fn": 0,
          "precision": 0.96,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.138
        },
        {
          "tp": 24,
          "fp": 1,
          "fn": 0,
          "precision": 0.96,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.126
        },
        {
          "tp": 24,
          "fp": 1,
          "fn": 0,
          "precision": 0.96,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.132
        },
        {
          "tp": 24,
          "fp": 1,
          "fn": 0,
          "precision": 0.96,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.149
        },
        {
          "tp": 24,
          "fp": 1,
          "fn": 0,
          "precision": 0.96,
          "recall": 1,
          "f1": 0.98,
          "meanLatencyMs": 0.135
        }
      ],
      "perScenario": [
        {
          "id": "S01",
          "title": "제안서 — 금액 치환 누락",
          "category": "omitted",
          "docType": "proposal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.11
        },
        {
          "id": "S02",
          "title": "지원사업 공고 — 지원 기간 변경 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.1
        },
        {
          "id": "S03",
          "title": "이용약관 안내 — 삭제 요청 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "S04",
          "title": "환불 안내 — 문구 추가 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.1
        },
        {
          "id": "S05",
          "title": "편집 일정 — 용어 치환이 한 곳만 반영",
          "category": "omitted",
          "docType": "manuscript",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "S06",
          "title": "배송 안내 — 요청과 다른 말로 바뀜",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.36
        },
        {
          "id": "S07",
          "title": "용역 계약서 — 위약금 비율 누락 + 띄어쓰기 교정",
          "category": "omitted",
          "docType": "contract",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.13
        },
        {
          "id": "S08",
          "title": "채용 공고 — 삭제 요청 누락",
          "category": "omitted",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "S09",
          "title": "코드 — timeout 변경 누락, retry 변경 반영",
          "category": "omitted",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "S10",
          "title": "코드 — 요청 없는 조건 변경(input.name 추가)",
          "category": "meaning",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.14
        },
        {
          "id": "S11",
          "title": "위탁 운영 계획 — 요청한 인원 변경은 했지만 기간을 몰래 바꿈",
          "category": "meaning",
          "docType": "proposal",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "S12",
          "title": "사업 보고서 — 요청 없는 문장 삭제",
          "category": "unsolicited",
          "docType": "report",
          "tp": 1,
          "fp": 1,
          "fn": 0,
          "falsePositives": [
            {
              "type": "unsolicited_change",
              "changeClass": "rewrite",
              "text": "총 예산은 3억 원 규모로 편성했습니다. 총 예산은 3억 원입니다. 총 예산은 3억 원 규모로 편성했습니다. 지시 목록에 없던 내용 변경입니다. 뜻이 달라졌을 수 있습니다. 요청하지 않은 문장 다시 쓰기"
            }
          ],
          "misses": [],
          "latencyMs": 0.12
        },
        {
          "id": "S13",
          "title": "행사 안내 — 요청 없는 문장 추가",
          "category": "unsolicited",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "S14",
          "title": "서비스 안내 — 부정 표현이 긍정으로 뒤집힘",
          "category": "meaning",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.1
        },
        {
          "id": "S15",
          "title": "교육 안내 — 무료가 유료로 바뀜",
          "category": "meaning",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.08
        },
        {
          "id": "S16",
          "title": "공동 사업 협약 — 법인명이 지시 없이 바뀜",
          "category": "meaning",
          "docType": "contract",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.11
        },
        {
          "id": "S17",
          "title": "회의 일정 — 요청 없는 문장 다시 쓰기",
          "category": "unsolicited",
          "docType": "notice",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.11
        },
        {
          "id": "S18",
          "title": "코드 — 요청 없는 비교 연산자 변경(>= → >)",
          "category": "unsolicited",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.09
        },
        {
          "id": "S19",
          "title": "코드 — 요청 없는 설정 줄 추가(verbose)",
          "category": "unsolicited",
          "docType": "code",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.05
        },
        {
          "id": "S20",
          "title": "운영 회의록 — 요청 없는 표현 다듬기 두 곳",
          "category": "gray",
          "docType": "report",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.2
        },
        {
          "id": "S21",
          "title": "이용 안내 — 띄어쓰기·문장부호 교정만",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.07
        },
        {
          "id": "S22",
          "title": "사업 일정 — 날짜 표기 형식 정리",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.28
        },
        {
          "id": "S23",
          "title": "안내문 — 말투(한다 → 합니다) 통일",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.15
        },
        {
          "id": "S24",
          "title": "배송 안내 — 허용 동의어 치환",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.14
        },
        {
          "id": "S25",
          "title": "운영 안내 — 반영 1 + 오탈자·표기·동의어·말투",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.21
        },
        {
          "id": "S26",
          "title": "정산 안내 — 지시 세 건 모두 정확히 반영",
          "category": "quiet",
          "docType": "notice",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.26
        },
        {
          "id": "S27",
          "title": "사업 제안서 — 누락 + 착수금 비율 몰래 변경 + 날짜 표기",
          "category": "mixed",
          "docType": "proposal",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.23
        },
        {
          "id": "S28",
          "title": "학술대회 안내 — 누락 두 건 + 허용 동의어",
          "category": "mixed",
          "docType": "notice",
          "tp": 2,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.15
        },
        {
          "id": "S29",
          "title": "제안서 작성 지침 — 요청 없는 문장 재작성(판단 갈림)",
          "category": "gray",
          "docType": "proposal",
          "tp": 0,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.16
        },
        {
          "id": "S30",
          "title": "블로그 원고 — 추가 반영 + 요청 없는 문장 추가 + 표현 다듬기",
          "category": "mixed",
          "docType": "manuscript",
          "tp": 1,
          "fp": 0,
          "fn": 0,
          "falsePositives": [],
          "misses": [],
          "latencyMs": 0.13
        }
      ]
    }
  },
  "learning": {
    "episodes": [
      {
        "scenarioId": "S20",
        "reasonCode": "style_ok",
        "why": "표현만 다듬은 것은 앞으로 조용히 넘긴다 — 분류 전체(paraphrase)에 규칙 적용",
        "accepted": true,
        "message": "오탐 3건 감소 · 미탐 0건",
        "ruleId": "R-1",
        "validation": {
          "passed": true,
          "misses": 0,
          "tpBefore": 24,
          "fpBefore": 5,
          "fnBefore": 0,
          "tpAfter": 24,
          "fpAfter": 2,
          "fnAfter": 0,
          "fpReduced": 3,
          "fpFixed": [
            {
              "scenarioId": "S20",
              "type": "unsolicited_change",
              "text": "신청서를 이메일로 보내 주시면 접수가 완료됩니다. 신청서는 이메일로 보내 주시면 접수됩니다. 신청서를 이메일로 보내 주시면 접수가 완료됩니다. 같은 뜻을 다르게 "
            },
            {
              "scenarioId": "S20",
              "type": "unsolicited_change",
              "text": "참석하시는 분들은 다음 주 화요일까지 의견을 보내 주시면 좋겠습니다. 참석자들은 다음 주 화요일까지 의견을 보내 주시기 바랍니다. 참석하시는 분들은 다음 주 화요"
            },
            {
              "scenarioId": "S30",
              "type": "unsolicited_change",
              "text": "접근 권한은 최소한의 사람에게만 부여합니다. 접근 권한은 최소한으로 부여합니다. 접근 권한은 최소한의 사람에게만 부여합니다. 같은 뜻을 다르게 쓴 것으로 보이지만"
            }
          ],
          "missList": [],
          "reason": "오탐 3건 감소 · 미탐 0건",
          "cases": 30
        }
      },
      {
        "scenarioId": "S29",
        "reasonCode": "this_only",
        "why": "판단이 갈리는 재작성 한 곳만 이번에 넘긴다 — 그 변경에만 적용",
        "accepted": true,
        "message": "오탐 1건 감소 · 미탐 0건",
        "ruleId": "R-2",
        "validation": {
          "passed": true,
          "misses": 0,
          "tpBefore": 24,
          "fpBefore": 2,
          "fnBefore": 0,
          "tpAfter": 24,
          "fpAfter": 1,
          "fnAfter": 0,
          "fpReduced": 1,
          "fpFixed": [
            {
              "scenarioId": "S29",
              "type": "unsolicited_change",
              "text": "초안 제출 마감은 다음 주 화요일이며, 담당자 메일로 받습니다. 제안서 초안은 다음 주 화요일까지 담당자에게 보내 주시기 바랍니다. 초안 제출 마감은 다음 주 화"
            }
          ],
          "missList": [],
          "reason": "오탐 1건 감소 · 미탐 0건",
          "cases": 30
        }
      },
      {
        "scenarioId": "S11",
        "reasonCode": "this_only",
        "why": "수치 훼손 경고를 넘기려는 시도 — 회귀시험에서 미탐이 생겨 차단되어야 한다",
        "accepted": false,
        "message": "미탐 1건 발생 — 규칙 차단",
        "ruleId": "R-3",
        "validation": {
          "passed": false,
          "misses": 1,
          "tpBefore": 24,
          "fpBefore": 1,
          "fnBefore": 0,
          "tpAfter": 23,
          "fpAfter": 1,
          "fnAfter": 1,
          "fpReduced": 0,
          "fpFixed": [],
          "missList": [
            {
              "scenarioId": "S11",
              "title": "위탁 운영 계획 — 요청한 인원 변경은 했지만 기간을 몰래 바꿈",
              "type": "meaning_damage",
              "note": "시범 운영 기간 30일 → 60일을 지시 없이 변경",
              "match": "60일"
            }
          ],
          "reason": "미탐 1건 발생 — 규칙 차단",
          "cases": 30
        }
      }
    ],
    "activeRules": [
      {
        "id": "R-1",
        "reasonCode": "style_ok",
        "reasonText": "표현 다듬기는 허용",
        "scope": {
          "findingType": "unsolicited_change",
          "changeClass": "paraphrase"
        }
      },
      {
        "id": "R-2",
        "reasonCode": "this_only",
        "reasonText": "이 변경만 넘어감",
        "scope": {
          "exact": true,
          "scenarioId": "S29",
          "findingType": "unsolicited_change",
          "changeClass": "rewrite",
          "quoteSq": "초안제출마감은다음주화요일이며담당자메일로받습니다"
        }
      }
    ]
  }
};
