// 제휴 문의 유형과 유형별 추가 질문(설문형 폼).
export type InquiryType = { value: string; label: string; desc: string; questions: { name: string; label: string; options?: string[] }[] }

export const INQUIRY_TYPES: InquiryType[] = [
  { value: 'banner', label: '광고 배너', desc: '본문·우측 배너, 하단 띠 지면', questions: [{ name: 'slot', label: '원하는 지면', options: ['우측 배너', '하단 띠', '칼럼 본문', '상관없음'] }, { name: 'period', label: '희망 기간', options: ['1개월', '3개월', '6개월 이상', '미정'] }] },
  { value: 'product', label: '제품 등록·정보 수정', desc: '제품 정보 보완, 이미지·판매처 연결', questions: [{ name: 'reportNo', label: '품목제조신고번호(있으면)' }, { name: 'change', label: '요청 내용', options: ['신규 등록', '정보 수정', '이미지 교체', '판매처 연결'] }] },
  { value: 'content', label: '콘텐츠 제휴', desc: '칼럼 공동 기획, 전문가 감수', questions: [{ name: 'format', label: '형식', options: ['칼럼', '인포그래픽', '전문가 감수', '기타'] }] },
  { value: 'data', label: '데이터·API', desc: '성분·음식 데이터 활용 문의', questions: [{ name: 'use', label: '활용 목적', options: ['서비스 연동', '연구', '내부 분석', '기타'] }] },
  { value: 'b2b', label: '기업 복지', desc: '임직원 영양 관리 콘텐츠·조합 분석', questions: [{ name: 'headcount', label: '대상 인원', options: ['50명 미만', '50~300명', '300~1,000명', '1,000명 이상'] }] },
  { value: 'review', label: '체험단·리뷰', desc: '제품 체험 콘텐츠(광고 표기 필수)', questions: [{ name: 'count', label: '희망 인원', options: ['5명 이하', '6~20명', '20명 이상'] }] },
  { value: 'etc', label: '기타', desc: '그 밖의 제안', questions: [] },
]

export const typeOf = (value: string | null | undefined) => INQUIRY_TYPES.find((t) => t.value === value) ?? INQUIRY_TYPES[INQUIRY_TYPES.length - 1]
