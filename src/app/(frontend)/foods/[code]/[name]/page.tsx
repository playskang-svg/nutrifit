import Link from 'next/link'
import { notFound, permanentRedirect } from 'next/navigation'

import { MacroDonut, MinuteBars, PctBars, StatTiles } from '@/components/data/Charts'
import { CoupangLinkBlock, SourceNote } from '@/components/data/Blocks'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { JsonLd } from '@/components/JsonLd'
import { baseUnit, foodPath, foodSlug, foodTitle, getFood, scale, similarFoods } from '@/lib/data/foods'
import { deeplinkFor } from '@/lib/data/products'
import { fmt } from '@/lib/data/format'
import { estimateGlycemic } from '@/lib/data/glycemic'
import { extraPhrase } from '@/lib/data/keywords'
import { burnEquivalents } from '@/lib/data/met'
import { dictByKey, dvPercent, FOOD_FIELDS } from '@/lib/data/refs'
import { foodSource, GI_REF, SOURCES } from '@/lib/data/sources'
import { thumbDataUri } from '@/lib/data/thumb'
import { crumbs, graph } from '@/lib/jsonld'
import { SITE_URL } from '@/lib/payload'
import { pageMeta } from '@/lib/seo'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ code: string; name: string }>; searchParams: Promise<{ per?: string }> }

const servingText = (f: { serving_amt: number | null; serving_unit: string | null }, unit: string) => (f.serving_amt ? `${fmt(f.serving_amt, 0)}${f.serving_unit ?? unit}` : `100${unit}`)

export async function generateMetadata({ params }: Props) {
  const { code } = await params
  const food = await getFood(decodeURIComponent(code))
  if (!food) return pageMeta({ title: '음식 정보를 찾을 수 없어요', description: '', path: '/foods' })
  const title = foodTitle(food)
  const unit = baseUnit(food)
  const extra = extraPhrase('A', food.rep ?? food.name, title)
  return pageMeta({
    title: `${title} ${servingText(food, unit)} 칼로리, 탄수화물(당류)·영양성분${extra ? ` · ${extra}` : ''}`,
    description: `${title} 1회 제공량(${servingText(food, unit)}) ${fmt(food.kcal, 0)}kcal, 탄수화물 ${fmt(food.carb)}g(당류 ${fmt(food.sugar)}g), 단백질 ${fmt(food.protein)}g, 지방 ${fmt(food.fat)}g, 나트륨 ${fmt(food.sodium, 0)}mg. 식약처 식품영양성분DB 기준, 1일 기준치 대비 %와 같은 칼로리 운동 시간까지.`,
    path: foodPath(food),
  })
}

export default async function FoodDetailPage({ params, searchParams }: Props) {
  const { code, name } = await params
  const food = await getFood(decodeURIComponent(code))
  if (!food) notFound()
  if (decodeURIComponent(name) !== foodSlug(food.name)) permanentRedirect(foodPath(food))
  const per100 = (await searchParams).per === '100' || !food.serving_amt
  const unit = baseUnit(food)
  const title = foodTitle(food)
  const v = (value: number | null | undefined) => scale(food, value, !per100)
  const basisText = per100 ? `100${unit}` : servingText(food, unit)
  const kcal = v(food.kcal)
  const glyc = estimateGlycemic(food.name, v(food.carb), v(food.fiber ?? food.n.fiber_g), v(food.sugar))
  const burn = kcal ? burnEquivalents(kcal) : []
  const [similar, coupang] = await Promise.all([similarFoods(food, 6), deeplinkFor(`food:${food.code}`)])
  const fields = FOOD_FIELDS.map((field) => {
    const raw = food.n[field.key] ?? (food as unknown as Record<string, number | null>)[field.key] ?? null
    const value = v(raw)
    return { field, value, pct: dvPercent(field, value) }
  }).filter((r) => r.value != null)
  const groups = ['기본', '비타민', '무기질', '지방산', '기타'] as const
  const dvRows = fields.filter((r) => r.pct != null && r.field.key !== 'energy_kcal')
  const sodiumPct = fields.find((r) => r.field.key === 'sodium_mg' || r.field.key === 'sodium')?.pct ?? null
  const signal = (kcal ?? 0) >= 600 || (sodiumPct ?? 0) >= 50 ? { tone: 'is-bad', text: '양을 줄여 드세요' } : (kcal ?? 0) >= 350 ? { tone: 'is-warn', text: '한 끼로 충분해요' } : { tone: 'is-ok', text: '가볍게 먹기 좋아요' }
  const path = foodPath(food)
  const src = foodSource(food.src)
  const nutritionLd = {
    '@type': 'NutritionInformation',
    servingSize: basisText,
    calories: `${fmt(kcal, 0)} kcal`,
    carbohydrateContent: `${fmt(v(food.carb))} g`,
    proteinContent: `${fmt(v(food.protein))} g`,
    fatContent: `${fmt(v(food.fat))} g`,
    sugarContent: food.sugar != null ? `${fmt(v(food.sugar))} g` : undefined,
    sodiumContent: food.sodium != null ? `${fmt(v(food.sodium), 0)} mg` : undefined,
    fiberContent: food.fiber != null ? `${fmt(v(food.fiber))} g` : undefined,
  }
  const trail = [
    { name: '음식 검색', path: '/foods' },
    ...(food.grp ? [{ name: food.grp, path: `/foods/group/${encodeURIComponent(food.grp)}` }] : []),
    { name: title, path },
  ]
  return (
    <div className="d-detail">
      <JsonLd data={graph(crumbs(trail), { '@type': 'WebPage', '@id': `${SITE_URL}${path}`, name: `${title} 칼로리·영양성분`, about: { '@type': 'Thing', name: title }, mainEntity: { '@type': 'Recipe', name: title, nutrition: nutritionLd } })} />
      <Breadcrumbs items={trail} />
      <section className="d-card">
        <div className="d-top is-plain">
          <div>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start' }}>
              <h1>{title}</h1>
              <Link className="d-pill" href={`/my?add=food:${encodeURIComponent(food.code)}#diet`}>
                오늘 식단에 추가 ⊕
              </Link>
            </div>
            <ul className="d-badges">
              <li className="is-gray">{food.data_type === '가공식품' ? '가공식품' : food.src === 'rda-kfct' ? '식재료' : '음식'} · {food.grp ?? '기타'}</li>
              <li className={signal.tone}>{signal.text}</li>
              {glyc ? <li className={glyc.level === 'high' ? 'is-bad' : glyc.level === 'mid' ? 'is-warn' : 'is-ok'}>{glyc.label}</li> : null}
            </ul>
            <div className="d-btns">
              <a className="d-btn" href="#nutrition">
                영양성분 전체 보기
              </a>
              <a className="d-btn is-green" href="#burn">
                같은 칼로리 운동
              </a>
            </div>
          </div>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          alt={`${title} 칼로리·탄단지 요약`}
          className="d-top__img"
          height={315}
          src={thumbDataUri({ kind: 'food', title, subtitle: `${basisText} 기준`, emoji: '🍽', stats: [{ label: '열량', value: `${fmt(kcal, 0)}kcal` }, { label: '탄수화물', value: `${fmt(v(food.carb))}g` }, { label: '단백질', value: `${fmt(v(food.protein))}g` }, { label: '지방', value: `${fmt(v(food.fat))}g` }] }, 600, 315)}
          style={{ maxWidth: 600 }}
          width={600}
        />
        {similar.length ? (
          <div className="d-sec">
            <h2>
              <em>{food.rep ?? food.name}</em>, 이런 음식과 비교해 보세요
            </h2>
            <ul className="d-list">
              {similar.slice(0, 3).map((s) => (
                <li key={s.code}>
                  <Link href={foodPath(s)}>
                    <b>{foodTitle(s)}</b>
                    <span className="d-list__side">{fmt(scale(s, s.kcal, true), 0)}kcal</span>
                    <small>
                      {servingText(s, baseUnit(s))} · 탄 {fmt(scale(s, s.carb, true))}g · 단 {fmt(scale(s, s.protein, true))}g · 지 {fmt(scale(s, s.fat, true))}g
                    </small>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </section>

      <nav className="d-pagetabs">
        <a className="is-on" href="#nutrition">
          칼로리, 영양정보
        </a>
        <a href="#tip">뉴트리핏 식단 Tip</a>
      </nav>

      <section className="d-card" id="nutrition">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          <h2 style={{ margin: 0 }}>칼로리·영양정보</h2>
          {food.serving_amt ? (
            <nav aria-label="기준량" className="d-toggle">
              <Link aria-current={!per100 ? 'true' : undefined} href={path} scroll={false}>
                1회 제공량({servingText(food, unit)})
              </Link>
              <Link aria-current={per100 ? 'true' : undefined} href={`${path}?per=100`} scroll={false}>
                100{unit}
              </Link>
            </nav>
          ) : null}
        </div>
        <div className="d-sec" style={{ borderTop: 0 }}>
          <StatTiles
            items={[
              { label: '열량', value: `${fmt(kcal, 0)}`, sub: 'kcal' },
              { label: '탄수화물', value: `${fmt(v(food.carb))}`, sub: 'g' },
              { label: '당류', value: `${fmt(v(food.sugar))}`, sub: 'g' },
              { label: '단백질', value: `${fmt(v(food.protein))}`, sub: 'g' },
              { label: '지방', value: `${fmt(v(food.fat))}`, sub: 'g' },
              { label: '나트륨', value: `${fmt(v(food.sodium), 0)}`, sub: 'mg', tone: (sodiumPct ?? 0) >= 50 ? 'warn' : undefined },
            ]}
          />
        </div>
        <div className="d-sec">
          <h2>탄수화물·단백질·지방 비율</h2>
          <MacroDonut carb={v(food.carb)} fat={v(food.fat)} kcal={kcal} protein={v(food.protein)} />
        </div>
        {dvRows.length ? (
          <div className="d-sec">
            <h2>1일 영양성분 기준치 대비</h2>
            <p className="d-sec__lead">{basisText}를 먹었을 때 식약처 1일 영양성분 기준치(2,000kcal 기준)의 몇 %인지 보여줘요.</p>
            <PctBars rows={dvRows.map((r) => ({ label: r.field.label, value: r.value, unit: r.field.unit, pct: r.pct, href: dictByKey(r.field.key) ? `/nutrients/${dictByKey(r.field.key)!.slug}` : undefined }))} />
          </div>
        ) : null}
        <div className="d-sec">
          <h2>전체 영양성분 ({basisText})</h2>
          <div className="d-grid2">
            {groups.map((g) => {
              const rows = fields.filter((r) => r.field.group === g)
              if (!rows.length) return null
              return (
                <table className="d-table" key={g}>
                  <caption style={{ textAlign: 'left', fontWeight: 700, padding: '6px 0' }}>{g}</caption>
                  <tbody>
                    {rows.map((r) => {
                      const dict = dictByKey(r.field.key)
                      return (
                        <tr key={r.field.key}>
                          <th scope="row">{dict ? <Link href={`/nutrients/${dict.slug}`}>{r.field.label}</Link> : r.field.label}</th>
                          <td className="num">
                            {fmt(r.value)}
                            {r.field.unit}
                          </td>
                          <td className="num">{r.pct == null ? '' : `${fmt(r.pct, 0)}%`}</td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              )
            })}
          </div>
          <p className="d-note">같은 음식이라도 재료·조리법·제공량에 따라 영양성분이 달라질 수 있어요. 값은 {src.org} {src.dataset}의 대표값이에요{food.basedate ? `(데이터 기준일 ${food.basedate})` : ''}.</p>
        </div>
        {glyc ? (
          <div className="d-sec">
            <h2>혈당 부담 (추정)</h2>
            <StatTiles
              items={[
                { label: '순탄수화물', value: fmt(glyc.netCarb), sub: 'g' },
                { label: '당류 비중', value: glyc.sugarShare == null ? '-' : `${fmt(glyc.sugarShare * 100, 0)}%` },
                { label: '판정', value: glyc.label.replace('(추정)', ''), tone: glyc.level === 'high' ? 'warn' : glyc.level === 'low' ? 'ok' : undefined },
              ]}
            />
            <p className="d-note">{glyc.basis}. 실제 혈당 반응은 사람·식사 순서·함께 먹은 음식에 따라 크게 달라요.</p>
            <Link className="d-pill" href="/food-gallery">
              혈당 부담 갤러리에서 비교하기 →
            </Link>
          </div>
        ) : null}
        <div className="d-sec" id="burn">
          <h2>
            <em>{fmt(kcal, 0)}kcal</em>를 쓰려면 (60kg, 보통 강도)
          </h2>
          {burn.length ? <MinuteBars items={burn.map((b) => ({ name: b.name, minutes: b.minutes, href: `/workout/${b.slug}` }))} /> : null}
          <p className="d-note">소모 칼로리 = MET × 3.5 × 체중(kg) × 시간(분) ÷ 200. 체중을 바꿔 계산하려면 운동 칼로리 계산기를 쓰세요.</p>
        </div>
        <SourceNote kind="food" sources={[src, SOURCES.dv, SOURCES.met, ...(glyc?.gi ? [GI_REF] : [])]} />
      </section>

      <section className="d-card" id="tip">
        <h2>뉴트리핏 식단 Tip</h2>
        <ul className="d-claims">
          {(food.sodium ?? 0) > 0 && (sodiumPct ?? 0) >= 30 ? <li>나트륨이 1일 기준치의 {fmt(sodiumPct, 0)}%예요. 국물은 남기고, 같은 날 다른 끼니는 싱겁게 맞춰 보세요.</li> : null}
          {(v(food.protein) ?? 0) >= 20 ? <li>단백질이 {fmt(v(food.protein))}g으로 넉넉해요. 한 끼 단백질 목표(20~30g)를 채울 수 있어요.</li> : <li>단백질이 {fmt(v(food.protein))}g이에요. 달걀·두부·닭가슴살 같은 단백질 반찬을 곁들이면 균형이 좋아져요.</li>}
          {glyc && glyc.level !== 'low' ? <li>탄수화물이 많은 편이에요. 채소·단백질을 먼저 먹고 탄수화물을 나중에 먹으면 혈당 상승 속도를 늦추는 데 도움이 될 수 있어요.</li> : null}
          <li>
            <Link href="/analysis">내 영양제와 식단을 함께 분석</Link>하면 부족하거나 과한 성분을 한 번에 볼 수 있어요.
          </li>
        </ul>
      </section>

      <section className="d-card">
        {/* Coupang only for this food itself (or the same raw food); nutrient-key matches to other products are not shown. */}
      <CoupangLinkBlock link={coupang} pageType="food" slug={`food:${food.code}`} />
      </section>
    </div>
  )
}
