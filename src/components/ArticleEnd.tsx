import { MEDICAL_NOTE, SITE_URL } from '@/lib/payload'
import type { Pick } from '@/payload-types'

import { PickCard } from './PickCard'
import { ShareBar } from './ShareBar'
import { SourceList } from './SourceList'

// The close of every post, nutrient and hub page: representative product, medical note, sources, share row.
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
  return (
    <footer className="article-end">
      {pick ? (
        <section aria-label="대표 제품" className="article-end__pick">
          <h2>대표 제품</h2>
          <PickCard page="article-end" pick={pick} />
        </section>
      ) : null}
      <p className="medical-note">{MEDICAL_NOTE}</p>
      <SourceList sources={sources ?? []} />
      <ShareBar title={title} url={`${SITE_URL}${path}`} />
    </footer>
  )
}
