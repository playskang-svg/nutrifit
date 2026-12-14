import { MEDICAL_NOTE, SITE_URL } from '@/lib/payload'
import type { Pick } from '@/payload-types'

import { PickCard } from './PickCard'
import { PostNutrients } from './PostNutrients'
import { ShareBar } from './ShareBar'
import { SourceList } from './SourceList'

// The close of every post, nutrient and hub page: representative product, nutrient links, medical note, sources, share row.
export function ArticleEnd({
  title,
  path,
  sources,
  pick,
}: {
  title: string
  path: string
  sources?: { label: string; url: string; publisher?: string | null; date?: string | null }[] | null
  // One representative product for readers who finished the article; omitted when the page has none.
  pick?: Pick | null
}) {
  // /health/<slug> 글은 자기가 속한 성분 허브로 돌아가는 길을 남깁니다(글 → 성분 → 제품).
  const postSlug = /^\/health\/([^/?#]+)$/.exec(path)?.[1] ?? null
  return (
    <footer className="article-end">
      {pick ? (
        <section aria-label="대표 제품" className="article-end__pick">
          <h2>대표 제품</h2>
          <PickCard page="article-end" pick={pick} />
        </section>
      ) : null}
      {postSlug ? <PostNutrients slug={decodeURIComponent(postSlug)} /> : null}
      <p className="medical-note">{MEDICAL_NOTE}</p>
      <SourceList sources={sources ?? []} />
      <ShareBar title={title} url={`${SITE_URL}${path}`} />
    </footer>
  )
}
