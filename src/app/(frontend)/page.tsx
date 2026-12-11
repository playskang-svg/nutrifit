import Link from 'next/link'

import { FeatureSlider, HomeHero, type Feature, type HeroSlide } from '@/components/home/HomeParts'
import { StatStrip } from '@/components/home/StatStrip'
import { first } from '@/lib/data/db'
import { fmt } from '@/lib/data/format'
import { TRUST_ORGS } from '@/lib/data/sources'
import { SITE_DESCRIPTION, SITE_TITLE } from '@/lib/payload'
import { findPublishedPosts } from '@/lib/queries'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

export const metadata = pageMeta({ title: SITE_TITLE, description: SITE_DESCRIPTION, path: '/', bare: true })

const SLIDES: HeroSlide[] = [
  { kicker: '식약처 음식 영양성분 그대로', title: '음식 칼로리 한눈에', accent: '뉴트리핏 음식 검색', href: '/foods', art: 'foods' },
  { kicker: '섭취기준 대비 과다·부족 확인', title: '영양제 조합 무료 분석', accent: '뉴트리핏 조합 분석기', href: '/analysis', art: 'analysis' },
  { kicker: '건강기능식품 신고 정보 공개', title: '기능성·주의사항 확인', accent: '뉴트리핏 영양제 검색', href: '/products', art: 'products' },
]

const FEATURES: Feature[] = [
  { icon: '🔎', line1: '식약처 신고 정보로', accent: '영양제 성분 확인', desc: '신고된 기능성과 섭취 주의사항을\n그대로 보여 드려요.', href: '/products', art: 'products' },
  { icon: '🍽️', line1: '음식 2만 2천 종의', accent: '영양성분 공개', desc: '1회 제공량과 100g 기준으로\n열량·당류를 확인해요.', href: '/foods', art: 'foods' },
  { icon: '💊', line1: '먹고 있는 영양제', accent: '과다·부족 확인', desc: '성분별 하루 합계를\n권장·상한 섭취량과 비교해요.', href: '/analysis', art: 'analysis' },
  { icon: '🩸', line1: '혈당지수 측정값으로', pre: '바로', accent: '혈당 부담 추정', desc: '혈당지수와 탄수화물 양으로\n음식별 부담을 추정해요.', href: '/food-gallery', art: 'glucose' },
  { icon: '🏃', line1: '먹은 만큼 움직였을까', accent: '운동 칼로리 계산', desc: '체중과 시간으로\n운동별 소모 칼로리를 계산해요.', href: '/workout', art: 'workout' },
  { icon: '📊', line1: '인기 아닌 공개 기준', accent: '기준별 제품 순위', desc: '원료 함량, 신고일 같은\n공개 기준으로만 정렬해요.', href: '/ranking', art: 'ranking' },
  { icon: '💬', line1: '궁금한 건 물어보세요', accent: '건강 질문 답변', desc: '공공 기준과 문헌을 확인해\n출처와 함께 답해요.', href: '/qna', art: 'qna' },
]

// Section order follows the benchmark home: hero carousel → service lines (+ our data counts) → feature slider → trust block.
export default async function HomePage() {
  const [foods, products, ingredients, risks] = await Promise.all([
    first<{ n: number }>('SELECT count(*) AS n FROM foods'),
    first<{ n: number }>('SELECT count(*) AS n FROM products WHERE is_material = 0'),
    first<{ n: number }>('SELECT count(*) AS n FROM hf_ingredients'),
    first<{ n: number }>('SELECT count(*) AS n FROM risk_items'),
  ])
  let columns = 0
  try {
    columns = (await findPublishedPosts({ limit: 1 })).totalDocs
  } catch {
    columns = 0
  }
  const stats = [
    { label: '음식 영양성분', value: fmt(foods?.n ?? 0, 0), unit: '종', href: '/foods', note: '공공 DB' },
    { label: '건강기능식품', value: fmt(products?.n ?? 0, 0), unit: '개', href: '/products', note: '' },
    { label: '기능성 원료', value: fmt(ingredients?.n ?? 0, 0), unit: '종', href: '/nutrients', note: '' },
    { label: '위해·회수 정보', value: fmt(risks?.n ?? 0, 0), unit: '건', href: '/safety', note: '식약처 공개' },
    { label: '영양 칼럼', value: fmt(columns, 0), unit: '편', href: '/columns', note: '' },
  ]
  return (
    <div className="h-home">
      <HomeHero slides={SLIDES} />
      <section aria-label="뉴트리핏 소개" className="h-intro">
        <div className="h-intro__kicker">공공 데이터와 공식 기준으로 만든 영양 정보 서비스</div>
        <div className="h-intro__l1">영양제, 음식, 혈당, 운동까지</div>
        <div className="h-intro__l2">뉴트리핏 하나로 근거부터 확인하세요</div>
        <StatStrip stats={stats} />
        <ul className="h-stats">
          {stats.map((s) => (
            <li key={s.label}>
              <Link href={s.href}>
                <small>{s.label}</small>
                <b>
                  {s.value}
                  <em>{s.unit}</em>
                </b>
              </Link>
            </li>
          ))}
        </ul>
      </section>
      <FeatureSlider items={FEATURES} />
      <section aria-labelledby="h-trust-title" className="h-trust">
        <h2 className="h-trust__title" id="h-trust-title">
          뉴트리핏은 출처를 밝혀요.
        </h2>
                <p className="h-trust__text">
          뉴트리핏은 국내외 공공 기관의 데이터셋과
          <br className="br-m" /> 기준만 사용하고
          <br className="br-d" /> 모든 화면 아래에
          <br className="br-m" /> 기관·데이터셋·기준일을 표기합니다.
        </p>
        <ul className="h-trust__orgs">
          {TRUST_ORGS.slice(0, 6).map((o) => (
            <li key={o.name}>
              <a href={o.url} rel="noopener" target="_blank">
                <b>{o.name}</b>
                <small>{o.what}</small>
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
