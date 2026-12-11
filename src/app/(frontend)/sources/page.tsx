import { SourceNote, TrustStrip } from '@/components/data/Blocks'
import { Hero, Wide } from '@/components/data/Wide'
import status from '@/data/gen/data-status.json'
import { first } from '@/lib/data/db'
import { fmt } from '@/lib/data/format'
import { GI_REF, SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ title: '데이터 출처·기준일', description: '뉴트리핏이 쓰는 공공 데이터의 기관, 데이터셋, 기준일, 이용 조건과 적재 건수를 모두 공개합니다.', path: '/sources' })

export default async function SourcesPage() {
  const counts = await Promise.all(
    ['foods', 'products', 'hf_ingredients', 'risk_items', 'rankings'].map(async (t) => [t, (await first<{ n: number }>(`SELECT count(*) AS n FROM ${t}`))?.n ?? 0] as const),
  )
  const label: Record<string, string> = { foods: '음식·식재료', products: '건강기능식품 신고 제품', hf_ingredients: '기능성 원료', risk_items: '위해·회수 항목', rankings: '랭킹 항목' }
  const all = [...Object.values(SOURCES), GI_REF]
  return (
    <Wide active="/sources">
      <Hero emoji="📚" text="화면마다 아래에 기관·데이터셋·기준일을 적어요. 여기서는 전체 목록과 이용 조건을 한 번에 볼 수 있어요." title="데이터 출처·기준일" tone="violet" />
      <section className="d-card">
        <h2>지금 적재된 데이터</h2>
        <dl className="d-tiles">
          {counts.map(([t, n]) => (
            <div key={t}>
              <dt>{label[t]}</dt>
              <dd>{fmt(n, 0)}</dd>
            </div>
          ))}
        </dl>
        <p className="d-note">데이터 빌드: {(status as { built: string }).built}. 공공누리 4유형(변경 금지) 자료는 본문을 옮기지 않고 수치 인용과 원문 링크만 둡니다.</p>
      </section>
      <section className="d-card">
        <h2>출처 목록</h2>
        <div className="d-tablewrap">
          <table className="d-table">
            <thead>
              <tr>
                <th>기관</th>
                <th>데이터셋</th>
                <th>기준일</th>
                <th>이용 조건</th>
              </tr>
            </thead>
            <tbody>
              {all.map((s) => (
                <tr key={s.dataset}>
                  <td>{s.org}</td>
                  <td>{s.url ? <a href={s.url} rel="noopener" target="_blank">{s.dataset}</a> : s.dataset}</td>
                  <td>{s.date ?? '-'}</td>
                  <td>{s.license ?? '출처 표기'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <TrustStrip />
      <SourceNote kind="general" sources={[SOURCES.foodDish, SOURCES.hfProducts, SOURCES.kdri]} />
    </Wide>
  )
}
