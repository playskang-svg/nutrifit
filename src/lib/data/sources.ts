import exercisesJson from '@/data/gen/exercises.json'
import foodSourcesJson from '@/data/gen/food-sources.json'
import interactionsJson from '@/data/gen/interactions.json'
import status from '@/data/gen/data-status.json'

import { REF_SOURCES } from './refs'

// One citation line under a data screen: 기관 · 데이터셋 · 기준일 (+ link).
export type SourceRef = { org: string; dataset: string; date?: string | null; url?: string | null; license?: string | null }

type Raw = Record<string, unknown> | null | undefined
const s = (v: unknown) => (v == null ? null : String(v))
const fromRaw = (raw: Raw, fallback: SourceRef): SourceRef =>
  raw
    ? {
        org: s(raw.org ?? raw.agency) ?? fallback.org,
        dataset: s(raw.dataset ?? raw.doc ?? raw.api) ?? fallback.dataset,
        date: s(raw.basedate ?? raw.published ?? raw.ref_date ?? raw.retrieved ?? raw.amended ?? raw.year) ?? fallback.date,
        url: s(raw.url ?? raw.finder) ?? fallback.url,
        license: s(raw.license) ?? fallback.license ?? null,
      }
    : fallback

const foodSources = foodSourcesJson as Record<string, Raw>
export const BUILT = (status as { built: string }).built

export const SOURCES = {
  foodDish: fromRaw(foodSources['kfcdb-food'], {
    org: '식품의약품안전처',
    dataset: '식품영양성분 데이터베이스(K-FCDB) 음식DB',
    date: '2026-11-25',
    url: 'https://various.foodsafetykorea.go.kr/nutrient/general/down/list.do',
  }),
  foodRaw: fromRaw(foodSources['rda-kfct'], {
    org: '농촌진흥청 국립농업과학원',
    dataset: '국가표준식품성분 DB 10.4',
    date: '2026-04-28',
    url: 'https://koreanfood.rda.go.kr',
  }),
  dv: fromRaw(REF_SOURCES.dv, {
    org: '식품의약품안전처',
    dataset: '식품 등의 표시·광고에 관한 법률 시행규칙 [별표 5] 1일 영양성분 기준치',
    date: '2022-11-28 개정',
    url: 'https://www.law.go.kr',
  }),
  kdri: {
    org: '보건복지부·한국영양학회',
    dataset: '2025 한국인 영양소 섭취기준(KDRIs) 요약표',
    date: '2025-12-31',
    url: s(REF_SOURCES.kdri?.url) ?? 'https://www.kns.or.kr/FileRoom/FileRoom.asp?BoardID=Kdr',
  } as SourceRef,
  efsa: fromRaw(REF_SOURCES.efsaUl, {
    org: 'EFSA(유럽식품안전청)',
    dataset: 'Overview on Tolerable Upper Intake Levels',
    date: '2025-08',
    url: 'https://www.efsa.europa.eu/en/interactive-pages/drvs',
  }),
  nih: { org: 'NIH Office of Dietary Supplements', dataset: 'Dietary Supplement Fact Sheets (Health Professional)', date: '2026-12-11 확인', url: 'https://ods.od.nih.gov/factsheets/list-all/' } as SourceRef,
  hfProducts: {
    org: '식품의약품안전처',
    dataset: '건강기능식품정보 OpenAPI(품목제조신고 사항)',
    date: '2026-12-11 수집',
    url: 'https://www.data.go.kr/data/15056760/openapi.do',
  } as SourceRef,
  hfIngredients: {
    org: '식품의약품안전처',
    dataset: '건강기능식품 종합정보 서비스 원료정보(고시형·개별인정형)',
    date: '2026-12-11 수집',
    url: 'https://data.mfds.go.kr/hid/opcaa01/ingdSrchLst.do',
  } as SourceRef,
  recall: {
    org: '식품의약품안전처',
    dataset: '수입식품 회수·판매중지 제품 정보 / 해외직구식품 반입차단 원료성분',
    date: '2026-12-11 수집',
    url: 'https://www.data.go.kr/data/15095378/openapi.do',
  } as SourceRef,
  monograph: fromRaw(interactionsJson.sources.monograph as Raw, {
    org: '식품의약품안전처',
    dataset: '건강기능식품원료별 상호작용 모노그래프',
    date: '2015-12-31',
    url: 'https://www.foodsafetykorea.go.kr',
  }),
  easydrug: {
    org: '식품의약품안전처',
    dataset: '의약품개요정보(e약은요)·DUR 병용금기 성분정보',
    date: '2026-12-11 수집',
    url: 'https://www.data.go.kr/data/15075057/openapi.do',
  } as SourceRef,
  pharm: { org: '대한약학회', dataset: '약학회지(Yakhak Hoeji) 약물-건강기능식품 상호작용 문헌', date: '2020', url: 'https://www.yakhak.org' } as SourceRef,
  met: fromRaw((exercisesJson as { source: Raw }).source, {
    org: 'Ainsworth BE 외',
    dataset: '2011 Compendium of Physical Activities',
    date: '2011',
    url: 'https://pacompendium.com/',
  }),
  kspo: { org: '서울올림픽기념국민체육진흥공단', dataset: '국민체력100 동영상 정보(공공누리 제1유형)', date: '2026-12-11 수집', url: 'https://www.data.go.kr/data/15108846/openapi.do' } as SourceRef,
  recipes: { org: '식품의약품안전처(식품안전나라)', dataset: '조리식품의 레시피 DB(COOKRCP01)', date: '2026-12-11 수집', url: 'https://www.foodsafetykorea.go.kr/api/openApiInfo.do' } as SourceRef,
  kdca: { org: '질병관리청', dataset: '국가건강정보포털 건강정보(원문 링크)', date: '2026-12-11 확인', url: 'https://health.kdca.go.kr' } as SourceRef,
} satisfies Record<string, SourceRef>

export type SourceKey = keyof typeof SOURCES
export const foodSource = (src: string | null | undefined) => (src === 'rda-kfct' ? SOURCES.foodRaw : SOURCES.foodDish)

// Footer trust block: institutions whose data the site actually uses, each linked to that data.
export const TRUST_ORGS = [
  { name: '식품의약품안전처', what: '식품영양성분DB·건강기능식품 신고정보·회수정보', url: 'https://various.foodsafetykorea.go.kr/nutrient/' },
  { name: '식품안전정보원', what: '수입식품·해외직구 위해정보(식품안전나라)', url: 'https://www.foodsafetykorea.go.kr' },
  { name: '한국영양학회', what: '2025 한국인 영양소 섭취기준', url: 'https://www.kns.or.kr' },
  { name: 'EFSA', what: '유럽 상한섭취량(UL)·식이기준치', url: 'https://www.efsa.europa.eu/en/interactive-pages/drvs' },
  { name: '대한약학회', what: '약물-건강기능식품 상호작용 문헌', url: 'https://www.yakhak.org' },
  { name: 'NIH ODS', what: '미국 국립보건원 영양제 팩트시트', url: 'https://ods.od.nih.gov/factsheets/list-all/' },
]

export const GI_REF: SourceRef = {
  org: '농촌진흥청 국립농업과학원',
  dataset: '한국인 다소비 탄수화물 식품의 혈당지수와 혈당부하지수(2015)',
  date: '2015',
  url: 'https://www.rda.go.kr/download_file/act/bookcafe069.PDF',
  license: '수치 인용·출처 표기',
}
