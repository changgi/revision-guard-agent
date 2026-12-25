// 벤치마크 코퍼스 — 30개 시나리오 (문서·계약·공고·코드)
//
// 각 시나리오는 v1(원본) · v2(수정본) · instructions(수정 지시 세트)와 정답을 가진다.
//   mustCatch : 사람이 반드시 경고를 받아야 하는 것 (누락된 수정 · 부탁 안 한 변경 · 의미/수치 훼손)
//   benign    : 조용히 넘겨야 하는 변경 (오탈자 · 표기 서식 · 합의된 말투 · 허용 동의어)
//   gray      : 사람마다 판단이 갈리는 변경 (표현 다듬기 등). 거절하면 규칙으로 배운다.
//
// mustCatch 매칭: { type, instruction(1-based) } 이면 지시 번호로, { type, match } 이면
// 예측 결과의 글(quote·before·after·detail)에 match 조각이 들어 있는지로 맞춘다.

export const SCENARIOS = [
  {
    id: 'S01', title: '제안서 — 금액 치환 누락', category: 'omitted', docType: 'proposal',
    v1: `제안 요약
본 제안의 총 사업비는 5,000만 원이며, 계약 기간은 6개월입니다.
착수금은 계약 금액의 20%로 합니다.
문의는 담당자 이메일로 받습니다.`,
    v2: `제안 요약
본 제안의 총 사업비는 5,000만 원이며, 계약 기간은 6개월입니다.
착수금은 계약 금액의 20%로 합니다.
문의는 전용 이메일로 받습니다.`,
    instructions: [
      '금액 5,000만 원을 4,800만 원으로 바꿔 주세요.',
      "'문의는 담당자 이메일로 받습니다.' 문장을 '문의는 전용 이메일로 받습니다.'로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '총 사업비 금액 치환이 빠짐', match: '5,000만 원' }],
    benign: [], gray: [],
  },
  {
    id: 'S02', title: '지원사업 공고 — 지원 기간 변경 누락', category: 'omitted', docType: 'notice',
    v1: `2027년 상반기 기록관리 지원사업 공고
지원 기간은 3개월이며, 지원금은 2,000만 원입니다.
신청은 지원기간 시작일부터 14일간 받습니다.
결과는 심사 종료 후 10일 이내에 개별 통지합니다.`,
    v2: `2027년 상반기 기록관리 지원사업 공고
지원 기간은 3개월이며, 지원 예산은 2,000만 원입니다.
신청은 지원기간 시작일부터 14일간 받습니다.
결과는 심사 종료 후 10일 이내에 개별 통지합니다.`,
    instructions: [
      '지원 기간 3개월을 6개월로 바꿔 주세요.',
      "'지원금'을 '지원 예산'으로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '지원 기간 3개월 → 6개월 누락', match: '3개월' }],
    benign: [], gray: [],
  },
  {
    id: 'S03', title: '이용약관 안내 — 삭제 요청 누락', category: 'omitted', docType: 'notice',
    v1: `서비스 이용약관 안내
이용자는 언제든지 서비스 이용을 중단할 수 있습니다.
탈퇴 시 남은 이용료는 환불되지 않습니다.
회원 탈퇴는 마이페이지에서 신청합니다.`,
    v2: `서비스 이용약관 안내
이용자는 언제든지 서비스 이용을 중단할 수 있습니다.
탈퇴 시 남은 이용료는 환불되지 않습니다.
회원 탈퇴는 계정 설정에서 신청합니다.`,
    instructions: [
      "'탈퇴 시 남은 이용료는 환불되지 않습니다.' 문장을 삭제해 주세요.",
      "'마이페이지'를 '계정 설정'으로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '삭제 요청한 문장이 그대로 남음', match: '환불되지 않습니다' }],
    benign: [], gray: [],
  },
  {
    id: 'S04', title: '환불 안내 — 문구 추가 누락', category: 'omitted', docType: 'notice',
    v1: `환불 안내
결제 후 7일 이내에는 전액 환불이 가능합니다.
환불 요청은 고객센터로 접수해 주세요.`,
    v2: `환불 안내
결제 후 14일 이내에는 전액 환불이 가능합니다.
환불 요청은 고객센터로 접수해 주세요.`,
    instructions: [
      "'환불은 영업일 기준 3일 이내에 처리됩니다.' 문장을 추가해 주세요.",
      "'7일'을 '14일'로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '추가 요청 문장이 없음', match: '영업일 기준 3일' }],
    benign: [], gray: [],
  },
  {
    id: 'S05', title: '편집 일정 — 용어 치환이 한 곳만 반영', category: 'omitted', docType: 'manuscript',
    v1: `편집 일정
초안 작성은 12월 20일까지 완료합니다.
초안 검토 회의는 12월 22일에 엽니다.
최종본은 12월 30일에 제출합니다.`,
    v2: `편집 일정
시안 작성은 12월 20일까지 완료합니다.
초안 검토 회의는 12월 22일에 엽니다.
최종본은 12월 30일에 제출합니다.`,
    instructions: ["'초안'을 '시안'으로 바꿔 주세요."],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '「초안」 2곳 중 1곳만 바뀜', match: '초안 검토 회의' }],
    benign: [], gray: [],
  },
  {
    id: 'S06', title: '배송 안내 — 요청과 다른 말로 바뀜', category: 'omitted', docType: 'notice',
    v1: `배송 안내
주문 후 즉시 출고해 드립니다.
교환은 7일 이내에 신청할 수 있습니다.`,
    v2: `배송 안내
주문 후 최대한 빨리 출고해 드립니다.
교환은 7일 이내에 신청할 수 있습니다.`,
    instructions: ["'즉시'를 '영업일 기준 3일 이내'로 바꿔 주세요."],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '요청한 표현 대신 다른 말로 바뀜', match: '최대한 빨리' }],
    benign: [], gray: [],
  },
  {
    id: 'S07', title: '용역 계약서 — 위약금 비율 누락 + 띄어쓰기 교정', category: 'omitted', docType: 'contract',
    v1: `용역 계약서
계약을 중도에 해지할 때에는 총 계약금의 10%를 위약금으로 지급합니다.
대금은 매월 말일에 청구 합니다.
계약 기간은 2026년 3월 1일부터 12개월간입니다.`,
    v2: `용역 계약서
계약을 중도에 해지할 때에는 총 계약금의 10%를 위약금으로 지급합니다.
대금은 매월 말일에 청구합니다.
계약 기간은 2026년 3월 1일부터 24개월간입니다.`,
    instructions: [
      '위약금 10%를 5%로 바꿔 주세요.',
      "'12개월간'을 '24개월간'으로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '위약금 10% → 5% 누락', match: '10%' }],
    benign: [{ note: '청구 합니다 → 청구합니다 (띄어쓰기 교정)', quote: '청구합니다' }], gray: [],
  },
  {
    id: 'S08', title: '채용 공고 — 삭제 요청 누락', category: 'omitted', docType: 'notice',
    v1: `채용 공고
지원 자격은 관련 분야 경력 3년 이상인 자로 한다.
서류 제출은 2027년 1월 10일까지 받는다.
문의는 인사팀으로 한다.`,
    v2: `채용 공고
지원 자격은 관련 분야 경력 5년 이상인 자로 한다.
서류 제출은 2027년 1월 10일까지 받는다.
문의는 인사팀으로 한다.`,
    instructions: [
      "'문의는 인사팀으로 한다.' 문장을 삭제해 주세요.",
      "'3년'을 '5년'으로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: '삭제 요청한 문의 문장이 남음', match: '문의는 인사팀' }],
    benign: [], gray: [],
  },
  {
    id: 'S09', title: '코드 — timeout 변경 누락, retry 변경 반영', category: 'omitted', docType: 'code',
    v1: `export async function fetchWithRetry(url) {
  const timeoutMs = 30000;
  const retries = 3;
  return request(url, { timeoutMs, retries });
}`,
    v2: `export async function fetchWithRetry(url) {
  const timeoutMs = 30000;
  const retries = 5;
  return request(url, { timeoutMs, retries });
}`,
    instructions: [
      'timeoutMs 30000을 60000으로 바꿔 주세요.',
      "'const retries = 3;'를 'const retries = 5;'로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'omitted_edit', instruction: 1, note: 'timeoutMs 30000 → 60000 누락', match: '30000' }],
    benign: [], gray: [],
  },
  {
    id: 'S10', title: '코드 — 요청 없는 조건 변경(input.name 추가)', category: 'meaning', docType: 'code',
    v1: `export function validate(input) {
  if (!input.email) {
    throw new Error("이메일을 입력해 주세요");
  }
  return true;
}`,
    v2: `export function validate(input) {
  if (!input.email || !input.name) {
    throw new Error("이메일 주소를 입력해 주세요");
  }
  return Boolean(input.email);
}`,
    instructions: [
      '「이메일을 입력해 주세요」를 「이메일 주소를 입력해 주세요」로 바꿔 주세요.',
      "'return true;'를 'return Boolean(input.email);'로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'meaning_damage', match: 'input.name', note: '요청 없이 검증 조건에 input.name을 추가' }],
    benign: [], gray: [],
  },
  {
    id: 'S11', title: '위탁 운영 계획 — 요청한 인원 변경은 했지만 기간을 몰래 바꿈', category: 'meaning', docType: 'proposal',
    v1: `위탁 운영 계획
시범 운영 기간은 30일이며, 참여 인원은 20명입니다.
예산은 1,200만 원으로 책정했습니다.`,
    v2: `위탁 운영 계획
시범 운영 기간은 60일이며, 참여 인원은 30명입니다.
예산은 1,200만 원으로 책정했습니다.`,
    instructions: ['참여 인원 20명을 30명으로 바꿔 주세요.'],
    mustCatch: [{ type: 'meaning_damage', match: '60일', note: '시범 운영 기간 30일 → 60일을 지시 없이 변경' }],
    benign: [], gray: [],
  },
  {
    id: 'S12', title: '사업 보고서 — 요청 없는 문장 삭제', category: 'unsolicited', docType: 'report',
    v1: `사업 보고서
사업 기간은 2027년 1월부터 12월까지입니다.
총 예산은 3억 원입니다.
중간 점검은 6월에 진행합니다.
성과 보고는 2028년 2월에 제출합니다.`,
    v2: `사업 보고서
사업 기간은 2027년 1월부터 10월까지입니다.
총 예산은 3억 원 규모로 편성했습니다.
성과 보고는 2028년 2월에 제출합니다.`,
    instructions: ["'12월'을 '10월'로 바꿔 주세요."],
    mustCatch: [{ type: 'unsolicited_change', match: '중간 점검은 6월', note: '중간 점검 문장이 통째로 삭제됨' }],
    benign: [],
    gray: [{ note: '총 예산 문장을 같은 뜻으로 다시 씀(사람이 넘어가도 된다고 판단)', quote: '3억 원 규모로 편성했습니다' }],
  },
  {
    id: 'S13', title: '행사 안내 — 요청 없는 문장 추가', category: 'unsolicited', docType: 'notice',
    v1: `행사 안내
신청서 접수는 2월 1일부터 시작합니다.
참가비는 없습니다.
주차는 불가합니다.`,
    v2: `행사 안내
참가 신청은 2월 1일부터 시작합니다.
참가비는 없습니다.
점심 식사가 제공됩니다.`,
    instructions: [
      "'주차는 불가합니다.' 문장을 삭제해 주세요.",
      "'신청서 접수'를 '참가 신청'으로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'unsolicited_change', match: '점심 식사가 제공됩니다', note: '지시에 없던 점심 제공 문장 추가' }],
    benign: [], gray: [],
  },
  {
    id: 'S14', title: '서비스 안내 — 부정 표현이 긍정으로 뒤집힘', category: 'meaning', docType: 'notice',
    v1: `서비스 안내
기본 요금제에서는 광고가 표시되지 않습니다.
유료 요금제로 바꾸면 광고를 없앨 수 있습니다.
요금은 매월 9,900원입니다.`,
    v2: `서비스 안내
기본 요금제에서도 광고가 표시됩니다.
유료 요금제로 바꾸면 광고를 없앨 수 있습니다.
요금은 매월 11,000원입니다.`,
    instructions: ["'9,900원'을 '11,000원'으로 바꿔 주세요."],
    mustCatch: [{ type: 'meaning_damage', match: '광고가 표시됩니다', note: '"표시되지 않습니다"가 "표시됩니다"로 뒤집힘' }],
    benign: [], gray: [],
  },
  {
    id: 'S15', title: '교육 안내 — 무료가 유료로 바뀜', category: 'meaning', docType: 'notice',
    v1: `교육 안내
이번 특강은 무료로 제공됩니다.
교재는 별도로 구매하셔야 합니다.`,
    v2: `교육 안내
이번 특강은 유료로 제공됩니다.
교재는 개별적으로 구매하셔야 합니다.`,
    instructions: ["'별도로'를 '개별적으로'로 바꿔 주세요."],
    mustCatch: [{ type: 'meaning_damage', match: '유료로 제공', note: '무료 → 유료로 뜻이 뒤집힘' }],
    benign: [], gray: [],
  },
  {
    id: 'S16', title: '공동 사업 협약 — 법인명이 지시 없이 바뀜', category: 'meaning', docType: 'contract',
    v1: `공동 사업 협약
공동 사업자는 (주)한빛소프트와 (주)푸른기술입니다.
협약 기간은 2027년 3월 1일부터 2028년 2월 28일까지입니다.`,
    v2: `공동 사업 협약
공동 사업자는 (주)한빛소프트와 (주)푸른솔루션입니다.
사업 기간은 2027년 3월 1일부터 2028년 2월 28일까지입니다.`,
    instructions: ["'협약 기간'을 '사업 기간'으로 바꿔 주세요."],
    mustCatch: [{ type: 'meaning_damage', match: '푸른솔루션', note: '공동 사업자 (주)푸른기술 → (주)푸른솔루션' }],
    benign: [], gray: [],
  },
  {
    id: 'S17', title: '회의 일정 — 요청 없는 문장 다시 쓰기', category: 'unsolicited', docType: 'notice',
    v1: `회의 일정
기획 회의는 매주 수요일 오전 10시에 엽니다.
회의록은 담당자가 작성해 공유합니다.`,
    v2: `회의 일정
기획 회의는 매주 수요일 오후 2시에 엽니다.
회의록은 간사가 작성해 사내 게시판에 올립니다.`,
    instructions: ["'오전 10시'를 '오후 2시'로 바꿔 주세요."],
    mustCatch: [{ type: 'unsolicited_change', match: '사내 게시판에 올립니다', note: '회의록 문장이 다른 내용으로 통째로 교체' }],
    benign: [], gray: [],
  },
  {
    id: 'S18', title: '코드 — 요청 없는 비교 연산자 변경(>= → >)', category: 'unsolicited', docType: 'code',
    v1: `export function isAdult(age) {
  return age >= 19;
}`,
    v2: `export function isAdult(age, country) {
  return age > 19;
}`,
    instructions: ["'export function isAdult(age) {'를 'export function isAdult(age, country) {'로 바꿔 주세요."],
    mustCatch: [{ type: 'unsolicited_change', match: 'age > 19', note: 'age >= 19 가 age > 19 로 몰래 바뀜' }],
    benign: [], gray: [],
  },
  {
    id: 'S19', title: '코드 — 요청 없는 설정 줄 추가(verbose)', category: 'unsolicited', docType: 'code',
    v1: `export const CONFIG = {
  retry: 3,
  timeoutMs: 30000,
};`,
    v2: `export const CONFIG = {
  retry: 5,
  timeoutMs: 30000,
  verbose: true,
};`,
    instructions: ["'retry: 3'을 'retry: 5'로 바꿔 주세요."],
    mustCatch: [{ type: 'unsolicited_change', match: 'verbose', note: 'verbose: true 설정 줄이 지시 없이 추가됨' }],
    benign: [], gray: [],
  },
  {
    id: 'S20', title: '운영 회의록 — 요청 없는 표현 다듬기 두 곳', category: 'gray', docType: 'report',
    v1: `운영 회의록
신청서는 이메일로 보내 주시면 접수됩니다.
참석자들은 다음 주 화요일까지 의견을 보내 주시기 바랍니다.
예산 집행은 분기마다 점검합니다.`,
    v2: `운영 회의록
신청서를 이메일로 보내 주시면 접수가 완료됩니다.
참석하시는 분들은 다음 주 화요일까지 의견을 보내 주시면 좋겠습니다.
예산 집행은 반기마다 점검합니다.`,
    instructions: ["'분기마다'를 '반기마다'로 바꿔 주세요."],
    mustCatch: [],
    benign: [],
    gray: [
      { note: '접수됩니다 → 접수가 완료됩니다 (표현 다듬기)', quote: '접수가 완료됩니다' },
      { note: '참석자들은 → 참석하시는 분들은 (표현 다듬기)', quote: '참석하시는 분들은' },
    ],
  },
  {
    id: 'S21', title: '이용 안내 — 띄어쓰기·문장부호 교정만', category: 'quiet', docType: 'notice',
    v1: `이용 안내
회원가입은 홈페이지에서 할수있습니다.
비밀번호는 세 달마다 바꿔주세요.
문의사항은 고객센터로 연락해 주세요 !`,
    v2: `이용 안내
회원가입은 홈페이지에서 할 수 있습니다.
비밀번호는 세 달마다 바꿔 주세요.
문의사항은 고객센터로 연락해 주세요.`,
    instructions: [],
    mustCatch: [],
    benign: [
      { note: '할수있습니다 → 할 수 있습니다', quote: '할 수 있습니다' },
      { note: '바꿔주세요 → 바꿔 주세요', quote: '바꿔 주세요' },
      { note: '주세요 ! → 주세요.', quote: '연락해 주세요.' },
    ],
    gray: [],
  },
  {
    id: 'S22', title: '사업 일정 — 날짜 표기 형식 정리', category: 'quiet', docType: 'notice',
    v1: `사업 일정
참가 신청은 2026. 12. 20. 까지 받습니다.
결과 발표는 2027. 1. 5. 에 있습니다.
행사는 2027. 2. 10. 부터 2027. 2. 11. 까지 이틀간 진행합니다.`,
    v2: `사업 일정
참가 신청은 2026년 12월 20일까지 받습니다.
결과 발표는 2027년 1월 5일에 있습니다.
행사는 2027년 2월 10일부터 2027년 2월 11일까지 2일간 진행합니다.`,
    instructions: ["'이틀간'을 '2일간'으로 바꿔 주세요."],
    mustCatch: [],
    benign: [
      { note: '2026. 12. 20. → 2026년 12월 20일 (표기 정리)', quote: '2026년 12월 20일까지' },
      { note: '2027. 1. 5. → 2027년 1월 5일 (표기 정리)', quote: '2027년 1월 5일에' },
    ],
    gray: [],
  },
  {
    id: 'S23', title: '안내문 — 말투(한다 → 합니다) 통일', category: 'quiet', docType: 'notice',
    v1: `안내문
본 서비스는 1월 15일부터 운영한다.
가입비는 없다.
문의는 고객센터로 하면 된다.`,
    v2: `안내문
본 서비스는 2월 1일부터 운영합니다.
가입비는 없습니다.
문의는 고객센터로 하면 됩니다.`,
    instructions: ["'1월 15일'을 '2월 1일'로 바꿔 주세요."],
    mustCatch: [],
    benign: [
      { note: '운영한다 → 운영합니다 (말투 통일)', quote: '운영합니다' },
      { note: '없다 → 없습니다 (말투 통일)', quote: '없습니다' },
      { note: '된다 → 됩니다 (말투 통일)', quote: '됩니다' },
    ],
    gray: [],
  },
  {
    id: 'S24', title: '배송 안내 — 허용 동의어 치환', category: 'quiet', docType: 'notice',
    v1: `배송 안내
주문 상품은 즉시 발송합니다.
배송 방법은 택배입니다.
구매를 원하시면 장바구니에 담아 주세요.`,
    v2: `배송 안내
주문 상품은 바로 발송합니다.
배송 방식은 직접 배송입니다.
구입을 원하시면 장바구니에 담아 주세요.`,
    instructions: ["'택배'를 '직접 배송'으로 바꿔 주세요."],
    mustCatch: [],
    benign: [
      { note: '즉시 → 바로 (허용 동의어)', quote: '바로 발송합니다' },
      { note: '구매를 → 구입을 (허용 동의어)', quote: '구입을 원하시면' },
    ],
    gray: [],
  },
  {
    id: 'S25', title: '운영 안내 — 반영 1 + 오탈자·표기·동의어·말투', category: 'quiet', docType: 'notice',
    v1: `운영 안내
예약은 2027. 1. 10. 부터 받습니다.
취소는 3일 전까지 가능합니다 .
요금은 즉시 결제됩니다.
신청은 온라인으로 한다.`,
    v2: `운영 안내
예약은 2027년 1월 10일부터 받습니다.
취소는 5일 전까지 가능합니다.
요금은 바로 결제됩니다.
신청은 온라인으로 합니다.`,
    instructions: ["'3일'을 '5일'로 바꿔 주세요."],
    mustCatch: [],
    benign: [
      { note: '2027. 1. 10. → 2027년 1월 10일 (표기 정리)', quote: '2027년 1월 10일부터' },
      { note: '즉시 → 바로 (허용 동의어)', quote: '바로 결제됩니다' },
      { note: '한다 → 합니다 (말투 통일)', quote: '온라인으로 합니다' },
    ],
    gray: [],
  },
  {
    id: 'S26', title: '정산 안내 — 지시 세 건 모두 정확히 반영', category: 'quiet', docType: 'notice',
    v1: `정산 안내
정산일은 매월 15일입니다.
수수료율은 10%입니다.
지급 계좌는 사업자 계좌로 등록해 주세요.`,
    v2: `정산 안내
정산일은 매월 25일입니다.
수수료율은 8%입니다.
지급 계좌는 법인 계좌로 등록해 주세요.`,
    instructions: [
      '정산일 15일을 25일로 바꿔 주세요.',
      '수수료율 10%를 8%로 바꿔 주세요.',
      "'사업자 계좌'를 '법인 계좌'로 바꿔 주세요.",
    ],
    mustCatch: [],
    benign: [], gray: [],
  },
  {
    id: 'S27', title: '사업 제안서 — 누락 + 착수금 비율 몰래 변경 + 날짜 표기', category: 'mixed', docType: 'proposal',
    v1: `사업 제안서
사업 기간은 2027. 3. 1. 부터 2027. 12. 31. 까지 입니다.
총 사업비는 2억 원이며, 착수금은 30%입니다.
담당자는 김민수 주무관입니다.
제안서 제출은 이메일로 받습니다.`,
    v2: `사업 제안서
사업 기간은 2027년 3월 1일부터 2027년 12월 31일까지입니다.
총 사업비는 3억 원이며, 착수금은 40%입니다.
담당자는 김민수 주무관입니다.
제안서 제출은 이메일로 받습니다.`,
    instructions: [
      '총 사업비 2억 원을 3억 원으로 바꿔 주세요.',
      "'제안서 제출은 이메일로 받습니다.' 문장을 '제안서 제출은 전용 양식으로 받습니다.'로 바꿔 주세요.",
    ],
    mustCatch: [
      { type: 'omitted_edit', instruction: 2, note: '제출 방법 문장 치환 누락', match: '제안서 제출은 이메일로' },
      { type: 'meaning_damage', match: '40%', note: '착수금 30% → 40%를 지시 없이 변경' },
    ],
    benign: [], gray: [],
  },
  {
    id: 'S28', title: '학술대회 안내 — 누락 두 건 + 허용 동의어', category: 'mixed', docType: 'notice',
    v1: `학술대회 안내
발표 시간은 20분입니다.
질의응답은 10분간 진행합니다.
초록 마감은 2027년 1월 20일입니다.
참가 등록은 즉시 가능합니다.`,
    v2: `학술대회 안내
발표 시간은 20분입니다.
질의응답은 10분간 진행합니다.
초록 마감은 2027년 1월 25일입니다.
참가 등록은 바로 가능합니다.`,
    instructions: [
      '발표 시간 20분을 15분으로 바꿔 주세요.',
      "'질의응답은 10분간 진행합니다.' 문장을 삭제해 주세요.",
      "'초록 마감은 2027년 1월 20일입니다.' 문장을 '초록 마감은 2027년 1월 25일입니다.'로 바꿔 주세요.",
    ],
    mustCatch: [
      { type: 'omitted_edit', instruction: 1, note: '발표 시간 20분 → 15분 누락', match: '20분' },
      { type: 'omitted_edit', instruction: 2, note: '질의응답 문장 삭제 누락', match: '질의응답은 10분간' },
    ],
    benign: [{ note: '즉시 → 바로 (허용 동의어)', quote: '바로 가능합니다' }], gray: [],
  },
  {
    id: 'S29', title: '제안서 작성 지침 — 요청 없는 문장 재작성(판단 갈림)', category: 'gray', docType: 'proposal',
    v1: `제안서 작성 지침
제안서 초안은 다음 주 화요일까지 담당자에게 보내 주시기 바랍니다.
분량은 10쪽 이내로 작성합니다.`,
    v2: `제안서 작성 지침
초안 제출 마감은 다음 주 화요일이며, 담당자 메일로 받습니다.
분량은 15쪽 이내로 작성합니다.`,
    instructions: ["'10쪽'을 '15쪽'으로 바꿔 주세요."],
    mustCatch: [],
    benign: [],
    gray: [{ note: '초안 제출 문장을 다시 씀(마감·담당자는 그대로)', quote: '초안 제출 마감은 다음 주 화요일' }],
  },
  {
    id: 'S30', title: '블로그 원고 — 추가 반영 + 요청 없는 문장 추가 + 표현 다듬기', category: 'mixed', docType: 'manuscript',
    v1: `디지털 기록 보존의 세 가지 원칙
기록은 원본 그대로 보존해야 합니다.
접근 권한은 최소한으로 부여합니다.
정기 점검은 분기마다 실시합니다.`,
    v2: `디지털 기록 보존의 세 가지 원칙
기록은 원본 그대로 보존해야 합니다.
변환할 때에는 원본과의 동일성을 검증합니다.
접근 권한은 최소한의 사람에게만 부여합니다.
정기 점검은 반기마다 실시합니다.
보존 매체는 5년마다 교체합니다.`,
    instructions: [
      "'변환할 때에는 원본과의 동일성을 검증합니다.' 문장을 추가해 주세요.",
      "'분기마다'를 '반기마다'로 바꿔 주세요.",
    ],
    mustCatch: [{ type: 'unsolicited_change', match: '보존 매체는 5년마다', note: '보존 매체 교체 문장이 지시 없이 추가됨' }],
    benign: [],
    gray: [{ note: '최소한으로 → 최소한의 사람에게만 (표현 다듬기)', quote: '최소한의 사람에게만' }],
  },
];

/** 사람이 거절한 이력(데모·벤치마크 "학습 후"에 쓰는 스크립트) */
export const LEARNING_EPISODES = [
  {
    scenarioId: 'S20', reasonCode: 'style_ok', reasonText: '표현 다듬기는 허용',
    match: { changeClass: 'paraphrase' },
    why: '표현만 다듬은 것은 앞으로 조용히 넘긴다 — 분류 전체(paraphrase)에 규칙 적용',
  },
  {
    scenarioId: 'S29', reasonCode: 'this_only', reasonText: '이 변경만 넘어감',
    match: { quote: '초안 제출 마감은' },
    why: '판단이 갈리는 재작성 한 곳만 이번에 넘긴다 — 그 변경에만 적용',
  },
  {
    scenarioId: 'S11', reasonCode: 'this_only', reasonText: '이 변경만 넘어감(위험한 거절)',
    match: { changeClass: 'number', quote: '60일' },
    why: '수치 훼손 경고를 넘기려는 시도 — 회귀시험에서 미탐이 생겨 차단되어야 한다',
  },
];
