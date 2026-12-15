import Link from 'next/link'

import { SourceNote } from '@/components/data/Blocks'
import { Hero, Tabs, Wide } from '@/components/data/Wide'
import { JsonLd } from '@/components/JsonLd'
import { imageForName } from '@/lib/data/affiliate'
import { productPath, type RankItem } from '@/lib/data/products'
import { productThumbDataUri } from '@/lib/data/thumb'
import { listLabel, listPath, RANK_CRITERIA, RANK_TABS } from '@/lib/data/ranking'
import { SOURCES } from '@/lib/data/sources'
import { crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'

export function RankingView({ list, items, subLists, activeTab }: { list: string; items: RankItem[]; subLists: string[]; activeTab: string }) {
  const label = listLabel(list)
  const path = listPath(list)
  return (
    <Wide active="/ranking">
      <JsonLd
        data={graph(crumbs([{ name: '랭킹', path: '/ranking' }, ...(list === 'all' ? [] : [{ name: label, path }])]), {
          '@type': 'ItemList',
          name: `${label} 영양제 공개 기준 정렬`,
          url: `${SITE_URL}${path}`,
          itemListElement: items.slice(0, 30).map((it) => ({ '@type': 'ListItem', position: it.rank, url: `${SITE_URL}${productPath(it)}`, name: it.name })),
        })}
      />
      <Hero emoji="📋" text="기능성 원료 수·1일 함량 표기·섭취기준 충족률로 정렬" title={`${label} 영양제 기준별 정렬`} tone="yellow" />
      <Tabs active={activeTab} items={RANK_TABS.map((t) => ({ label: t.label, href: t.href }))} />
      {subLists.length ? (
        <ul className="d-chips" style={{ marginBottom: 24 }}>
          {subLists.map((l) => (
            <li key={l}>
              <Link aria-current={l === list ? 'page' : undefined} href={listPath(l)}>
                {listLabel(l)}
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
      <section className="d-card">
        <h2>
          <em>{label}</em> 공개 기준 정렬 {items.length}개
        </h2>
        <p className="d-note">정렬 기준: 식약처 인정 기능성 원료 수, 1일 함량 표기 성분 수, 성인 섭취기준 충족률(최대 100%). 위해·회수 이력이나 상한 초과 성분이 있으면 제외하고, 같은 점수면 최근 신고 제품이 먼저예요. 인기·판매량·후기 순위가 아니에요.</p>
        {items.length ? (
          <div className="d-aff">
            <ol>
              {items.map((it) => {
                const image =
                  imageForName(it.name, it.brand ?? it.company) ??
                  productThumbDataUri({ name: it.name, company: it.brand || it.company, shape: it.shape, meta: label })
                return (
                  <li className="d-aff__item d-rankcard" key={it.id}>
                    <Link className="d-aff__link" href={productPath(it)}>
                      <span className="d-rankcard__no">{it.rank}</span>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img alt={it.name} height={240} loading="lazy" src={image} width={240} />
                      <span className="d-aff__brand">{it.brand || it.company || ''}</span>
                      <span className="d-aff__name">{it.name}</span>
                      <span className="d-search__meta">{it.reason}</span>
                    </Link>
                  </li>
                )
              })}
            </ol>
          </div>
        ) : (
          <p className="d-empty">이 기준에 맞는 제품이 아직 없어요.</p>
        )}
      </section>
      <section className="d-card">
        <h2>정렬 기준</h2>
        <ol className="d-claims">
          {RANK_CRITERIA.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        <p className="d-note">광고비·제휴 여부는 순위에 반영하지 않습니다. 이 순위는 &lsquo;표기 정보가 충실하고 기준에 맞는 제품&rsquo;을 찾는 출발점이며 효과의 크기를 뜻하지 않아요.</p>
        <SourceNote kind="supplement" sources={[SOURCES.hfProducts, SOURCES.kdri, SOURCES.recall]} />
      </section>
    </Wide>
  )
}
