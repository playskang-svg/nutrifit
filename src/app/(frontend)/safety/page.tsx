import { SourceNote } from '@/components/data/Blocks'
import { Hero, Tabs, Wide } from '@/components/data/Wide'
import { ymd } from '@/lib/data/format'
import { blockedIngredients, recentRecalls } from '@/lib/data/products'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'
export const metadata = pageMeta({ title: '영양제·식품 위해·회수 정보', description: '식약처 회수·판매중지와 해외 위해 원료 차단 목록을 최신순으로 확인하세요. 구매 전 제품명을 검색해 보세요.', path: '/safety' })

export default async function SafetyPage({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const tab = (await searchParams).tab === 'blocked' ? 'blocked' : 'recall'
  const rows = tab === 'blocked' ? await blockedIngredients(200) : await recentRecalls(100)
  return (
    <Wide active="/safety">
      <Hero emoji="🚨" text="식약처가 공개한 회수·판매중지 제품과 해외 직구 위해 원료 목록이에요. 영양제 상세 화면에도 같은 이력이 경고로 표시돼요." title="위해·회수 정보" tone="gray" />
      <Tabs active={tab === 'blocked' ? '/safety?tab=blocked' : '/safety'} items={[{ label: '수입식품 회수', href: '/safety' }, { label: '해외 위해 원료', href: '/safety?tab=blocked' }]} />
      <section className="d-card">
        <ul className="d-list">
          {rows.map((r) => (
            <li key={r.id}>
              <div>
                <b>{r.product}</b>
                <span className="d-list__side">{ymd(r.date)}</span>
                <small>
                  {r.company ? `${r.company} · ` : ''}
                  {r.reason ?? ''}
                  {r.name_en ? ` · ${r.name_en}` : ''}
                  {r.hf ? ' · 건강기능식품' : ''}
                </small>
              </div>
            </li>
          ))}
        </ul>
        <SourceNote kind="supplement" sources={[SOURCES.recall]} />
      </section>
    </Wide>
  )
}
