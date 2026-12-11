import Link from 'next/link'

import { SourceNote } from '@/components/data/Blocks'
import { Hero, Wide } from '@/components/data/Wide'
import { SOURCES } from '@/lib/data/sources'
import { pageMeta } from '@/lib/seo'

export const metadata = { ...pageMeta({ title: '레시피 (준비 중)', description: '식약처 조리식품 레시피 데이터를 연결하는 중입니다.', path: '/foods/recipes' }), robots: { index: false, follow: true } }

// 식품안전나라 조리식품 레시피 API 키 발급(본인인증) 전까지 준비 중. 데이터가 들어오면 목록·상세로 교체한다.
export default function RecipesPage() {
  return (
    <Wide active="/foods">
      <Hero emoji="🥘" text="식약처 '조리식품의 레시피 DB'를 연결하는 중이에요. 데이터 확보 후 열량·나트륨이 계산된 레시피를 공개합니다." title="레시피는 준비 중이에요" tone="gray" />
      <section className="d-card">
        <h2>그동안 이렇게 써 보세요</h2>
        <ul className="d-list">
          <li><Link href="/foods"><b>음식 이름으로 칼로리 찾기</b><small>2만 2천여 종 음식·식재료의 영양성분</small></Link></li>
          <li><Link href="/food-gallery"><b>혈당 부담 갤러리</b><small>탄수화물 구성과 문헌 GI로 추정한 혈당 부담</small></Link></li>
          <li><Link href="/workout"><b>운동 칼로리 계산</b><small>먹은 만큼 움직이려면 몇 분?</small></Link></li>
        </ul>
        <SourceNote kind="food" sources={[SOURCES.foodDish]} />
      </section>
    </Wide>
  )
}
