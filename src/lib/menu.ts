// Full menu tree (명세 1-2 기준). 스토어·앱 다운로드·커뮤니티는 빼고 우리 웹 기능으로 대체했다.
export type MenuNode = { label: string; href: string; emoji?: string; badge?: string; children?: { label: string; href: string; badge?: string }[] }

export const MENU_TREE: MenuNode[] = [
  { label: '영양제 조합 무료 분석', href: '/analysis', emoji: '🧪', badge: '무료' },
  { label: '영양제 검색', href: '/products', emoji: '💊' },
  {
    label: '영양성분 검색',
    href: '/nutrients',
    emoji: '🧬',
    children: [
      { label: '인기 성분 정보', href: '/nutrients/popular' },
      { label: '비타민 정보', href: '/nutrients?tab=vitamin' },
      { label: '미네랄 정보', href: '/nutrients?tab=mineral' },
      { label: '기타 성분 정보', href: '/nutrients?tab=etc' },
    ],
  },
  {
    label: '영양제 인기 순위',
    href: '/ranking',
    emoji: '🏆',
    children: [
      { label: '전체 순위', href: '/ranking' },
      { label: '성별·연령별 순위', href: '/ranking/sexage/F-25' },
      { label: '성분별 순위', href: '/ranking/nutrient/arginine' },
      { label: '건강고민별 순위', href: '/ranking/concern/anemia' },
      { label: '상태별 순위', href: '/ranking/life/lactating' },
      { label: '효능별 찾기', href: '/hig' },
    ],
  },
  {
    label: '음식',
    href: '/foods',
    emoji: '🍽',
    children: [
      { label: '자주 먹는 인기 음식 Top10', href: '/foods/top10' },
      { label: '음식 영양성분 검색', href: '/foods' },
      { label: '음식 분류별 보기', href: '/foods/group' },
      { label: '음식별 혈당 부담 보기', href: '/food-gallery' },
      { label: '운동 칼로리 계산', href: '/workout' },
    ],
  },
  {
    label: '건강 정보',
    href: '/health',
    emoji: '🩺',
    children: [
      { label: '몸 고민별 영양 정보', href: '/body' },
      { label: '증상 찾기', href: '/symptoms' },
      { label: '생애주기별 영양 정보', href: '/life' },
      { label: '건강 정보 전체', href: '/health' },
    ],
  },
  {
    label: '칼럼',
    href: '/columns',
    emoji: '📝',
    children: [
      { label: '건강 꿀팁', href: '/columns?category=TIP' },
      { label: '건강 Q&A', href: '/qna' },
      { label: '성분·제품 비교', href: '/columns?category=COMPARE' },
      { label: '전체 칼럼', href: '/columns' },
    ],
  },
  {
    label: '뉴트리핏 소개',
    href: '/sources',
    emoji: '📚',
    children: [
      { label: '데이터 출처·기준일', href: '/sources' },
      { label: '위해·회수 정보', href: '/safety' },
      { label: '제휴 문의', href: '/partnership' },
    ],
  },
]

export type SearchTarget = 'supplement' | 'food' | 'column' | 'glucose'
export const SEARCH_TARGETS: { value: SearchTarget; label: string; emoji: string; path: string; placeholder: string }[] = [
  { value: 'supplement', label: '영양제', emoji: '💊', path: '/products', placeholder: '영양제 검색' },
  { value: 'food', label: '음식', emoji: '🍽', path: '/foods', placeholder: '음식 검색' },
  { value: 'column', label: '칼럼', emoji: '📝', path: '/columns', placeholder: '칼럼 검색' },
  { value: 'glucose', label: '혈당', emoji: '🩸', path: '/food-gallery', placeholder: '혈당 궁금한 음식 검색' },
]

// Left wing (3단 레이아웃) groups. The first item is the highlighted CTA.
export const SIDE_GROUPS: { title: string; items: { label: string; href: string }[] }[] = [
  {
    title: '영양제',
    items: [
      { label: '제품 검색', href: '/products' },
      { label: '영양성분', href: '/nutrients' },
      { label: '인기 성분 100', href: '/nutrients/popular' },
      { label: '건강고민', href: '/hig' },
      { label: '랭킹', href: '/ranking' },
      { label: '브랜드', href: '/products/brand' },
      { label: '위해·회수', href: '/safety' },
    ],
  },
  {
    title: '음식',
    items: [
      { label: '음식 검색', href: '/foods' },
      { label: '분류별 보기', href: '/foods/group' },
      { label: '혈당 갤러리', href: '/food-gallery' },
      { label: '운동 칼로리', href: '/workout' },
    ],
  },
  {
    title: '읽을거리',
    items: [
      { label: '칼럼', href: '/columns' },
      { label: '건강 Q&A', href: '/qna' },
      { label: '건강 정보', href: '/health' },
      { label: '몸 고민', href: '/body' },
      { label: '증상 찾기', href: '/symptoms' },
      { label: '생애주기', href: '/life' },
    ],
  },
]
