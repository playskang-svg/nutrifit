import Link from 'next/link'

import { comparePath, compareSpec } from '@/lib/data/compare'
import { nutrientHubsOfPost, nutrientNames } from '@/lib/queries'

// 글 → 성분 → 제품 역방향 링크. 글은 자기가 속한 성분 허브만 보여 주고(없으면 아무것도 그리지 않음),
// 성분 페이지에서 1일 기준·부족·과다·제품 목록으로, 비교 화면에서 제품 3개로 이어집니다.
export async function PostNutrients({ slug }: { slug: string }) {
  const hubs = await nutrientHubsOfPost(slug)
  if (!hubs.length) return null
  const names = await nutrientNames(hubs)
  const comparable = hubs.filter((hub) => compareSpec(hub))
  return (
    <section aria-label="이 글의 성분" className="block">
      <h2>이 글에서 다루는 성분</h2>
      <ul className="d-chips">
        {hubs.map((hub) => (
          <li key={hub}>
            <Link href={`/nutrients/${hub}`}>{names.get(hub) ?? hub}</Link>
          </li>
        ))}
      </ul>
      {comparable.length ? (
        <>
          <p style={{ marginTop: 12, marginBottom: 6 }}>
            <small>제품 3개를 같은 기준으로 놓고 보고 싶다면</small>
          </p>
          <ul className="d-chips">
            {comparable.map((hub) => (
              <li key={`compare-${hub}`}>
                <Link href={comparePath(hub)}>{names.get(hub) ?? hub} 제품 비교</Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}
      <p style={{ marginTop: 12 }}>
        <small>성분 페이지에서 하루 섭취기준, 부족·과다 때의 신호, 많이 든 음식, 신고 제품 목록을 함께 볼 수 있어요.</small>
      </p>
    </section>
  )
}
