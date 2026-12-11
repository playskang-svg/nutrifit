import Link from 'next/link'

import { JsonLd } from '@/components/JsonLd'
import { first } from '@/lib/data/db'
import { fmt } from '@/lib/data/format'
import { faqPage, graph } from '@/lib/jsonld'
import { INQUIRY_TYPES } from '@/lib/partnership'
import { findPublishedPosts } from '@/lib/queries'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({
  title: '제휴 문의 · 광고, 제품 등록, 데이터, 기업 복지',
  description: '공공데이터 기반 영양 정보 서비스 뉴트리핏과 광고·제품 정보·콘텐츠·데이터·기업 복지 제휴를 시작하세요.',
  path: '/partnership',
})

const FAQ = [
  { q: '광고 제품도 랭킹이나 판정에 반영되나요?', a: '아니요. 랭킹·조합 분석·성분 판정은 식약처 신고 정보와 섭취기준으로만 계산하며 광고·제휴 여부를 반영하지 않습니다. 광고 지면은 정보 영역과 구분해 표시합니다.' },
  { q: '어떤 업종이 광고할 수 있나요?', a: '건강기능식품, 일반식품·간편식, 운동·헬스케어 서비스, 약국·검진 등 건강 관련 업종이 가능합니다. 질병 치료 효능을 표방하거나 식약처 기준을 벗어난 표현이 있는 소재는 게재하지 않습니다.' },
  { q: '제품 정보가 틀리면 어떻게 고치나요?', a: "'제품 등록·정보 수정'으로 문의해 주세요. 제품 정보는 식약처 신고 내용을 기준으로 하므로, 신고 내용과 다른 수정은 근거 서류를 확인한 뒤 반영합니다." },
  { q: '문의 후 얼마 만에 답을 받나요?', a: '영업일 기준 3일 안에 남겨 주신 이메일로 답변드립니다. 내용 확인을 위해 추가 자료를 요청할 수 있습니다.' },
]

const SLOTS = [
  { title: '상세 페이지 상품 카드', text: '제품·성분·음식 상세의 상품 이미지 카드 자리', d: 'M10 20h100v50H10z M18 28h30v30H18z M56 30h46v6H56z M56 42h30v6H56z' },
  { title: '칼럼 본문', text: '주제가 맞는 칼럼 본문 중간 정보 블록', d: 'M10 14h100v6H10z M10 26h80v6H10z M10 40h100v22H10z M10 68h70v6H10z' },
  { title: '우측 배너', text: '목록·허브 화면 오른쪽 날개 배너(260×287)', d: 'M10 10h60v70H10z M78 10h32v46H78z M78 60h32v12H78z' },
  { title: '하단 띠', text: '스크롤하면 올라오는 화면 아래 보라 띠', d: 'M10 10h100v54H10z M10 66h100v14H10z' },
]

export default async function PartnershipPage() {
  const [foods, products, ingredients] = await Promise.all([
    first<{ n: number }>('SELECT count(*) AS n FROM foods'),
    first<{ n: number }>('SELECT count(*) AS n FROM products WHERE is_material = 0'),
    first<{ n: number }>('SELECT count(*) AS n FROM hf_ingredients'),
  ])
  let columns = 0
  try {
    columns = (await findPublishedPosts({ limit: 1 })).totalDocs
  } catch {
    columns = 0
  }
  return (
    <div className="p-page">
      <JsonLd data={graph(faqPage(FAQ))} />
      <section className="p-hero">
        <small>NUTRIFIT PARTNERSHIP</small>
        <h1>
          믿을 수 있는 영양 정보로,
          <br />
          비즈니스의 성장을 함께합니다
        </h1>
        <div className="p-hero__btns">
          <Link href="/partnership/form?type=banner">광고 · 제휴 문의하기</Link>
          <Link href="/partnership/form?type=b2b">임직원 프로그램 문의하기</Link>
        </div>
      </section>
      <section className="p-scale">
        <div className="p-scale__inner">
          <div>
            <h2>
              공공데이터 {fmt((foods?.n ?? 0) + (products?.n ?? 0), 0)}건을 정리한 뉴트리핏,
              <br />
              이제 비즈니스와 함께합니다.
            </h2>
            <p>식약처·한국영양학회 기준으로 정리한 음식·영양제 정보 위에서 건강에 진심인 독자를 만나세요.</p>
          </div>
          <dl>
            <div>
              <dt>음식·식재료</dt>
              <dd>{fmt(foods?.n ?? 0, 0)}</dd>
            </div>
            <div>
              <dt>건강기능식품</dt>
              <dd>{fmt(products?.n ?? 0, 0)}</dd>
            </div>
            <div>
              <dt>기능성 원료</dt>
              <dd>{fmt(ingredients?.n ?? 0, 0)}</dd>
            </div>
            {columns ? (
              <div>
                <dt>칼럼·건강 정보</dt>
                <dd>{fmt(columns, 0)}</dd>
              </div>
            ) : null}
          </dl>
        </div>
      </section>

      <section className="p-sec">
        <small>TARGET</small>
        <h2>먹기 전에 확인하는 독자</h2>
        <p>영양제를 사기 전 성분·함량·주의사항을 비교하는 사람, 식단의 칼로리와 혈당 부담을 챙기는 사람, 가족의 영양제를 대신 고르는 사람이 찾아옵니다.</p>
      </section>

      <section className="p-sec">
        <small>INDUSTRY</small>
        <h2>이런 업종과 함께할 수 있어요</h2>
        <div className="p-cards">
          {[
            { ico: '💊', t: '건강기능식품', p: '기능성·함량 정보와 함께 제품을 소개하세요.' },
            { ico: '🥗', t: '식품·간편식', p: '칼로리·영양성분 화면에서 식단 고민에 답하세요.' },
            { ico: '🏃', t: '운동·헬스케어', p: '운동 칼로리, 혈당 부담 화면의 독자를 만나세요.' },
            { ico: '🏥', t: '약국·검진·병원', p: '복용약·상호작용을 확인하는 독자에게 전문 상담을 알리세요.' },
          ].map((c) => (
            <div key={c.t}>
              <span aria-hidden="true" className="p-ico">
                {c.ico}
              </span>
              <b>{c.t}</b>
              <p>{c.p}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="p-sec">
        <small>PLACEMENT</small>
        <h2>광고가 노출되는 지면</h2>
        <div className="p-slots">
          {SLOTS.map((s) => (
            <div key={s.title}>
              <svg aria-hidden="true" viewBox="0 0 120 90">
                <rect fill="#F4F2FF" height="90" rx="10" width="120" />
                <path d={s.d} fill="#A084FF" opacity=".55" />
              </svg>
              <div>
                <b>{s.title}</b>
                <p>{s.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="p-sec">
        <small>PARTNERS</small>
        <h2>함께한 브랜드</h2>
        <div className="p-first">
          <b>첫 파트너를 찾습니다</b>
          <p style={{ margin: 0, color: 'var(--muted)' }}>실제 제휴가 시작되면 이 자리에 함께한 브랜드를 소개합니다.</p>
          <Link className="d-btn" href="/partnership/form?type=banner">
            첫 파트너 되기
          </Link>
        </div>
      </section>

      <section className="p-sec">
        <small>B2B</small>
        <h2>임직원 영양 관리, 뉴트리핏으로</h2>
        <p>건강검진 이후 무엇을 먹고 무엇을 줄여야 할지, 공공 기준으로 정리한 콘텐츠와 조합 분석을 임직원에게 제공합니다.</p>
        <div className="p-b2b">
          <div>
            <b>영양 관리 콘텐츠</b>
            <p>혈압·혈당·간 수치 등 검진 항목별 식단·성분 가이드를 사내 채널용으로 제공합니다.</p>
          </div>
          <div>
            <b>영양제 조합 분석</b>
            <p>임직원이 먹는 영양제 조합의 과잉·부족·상호작용을 섭취기준으로 점검합니다.</p>
          </div>
          <div>
            <b>맞춤 리포트</b>
            <p>개인 정보 없이 집계한 관심 주제 리포트로 복지 프로그램을 설계하세요.</p>
          </div>
        </div>
      </section>

      <section className="p-sec">
        <small>CONTACT</small>
        <h2>문의 유형을 골라 주세요</h2>
        <div className="p-types">
          {INQUIRY_TYPES.map((t) => (
            <Link href={`/partnership/form?type=${t.value}`} key={t.value}>
              <b>{t.label}</b>
              <span>{t.desc}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="p-sec p-faq">
        <small>FAQ</small>
        <h2>자주 묻는 질문</h2>
        {FAQ.map((f) => (
          <details key={f.q}>
            <summary>{f.q}</summary>
            <p>{f.a}</p>
          </details>
        ))}
      </section>

      <section className="p-end">
        <h2>정확한 정보 위에서, 함께 성장해요</h2>
        <Link href="/partnership/form">제휴 문의하기</Link>
      </section>
    </div>
  )
}
