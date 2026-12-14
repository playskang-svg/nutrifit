import Link from 'next/link'

type Source = { label: string; url: string; publisher?: string | null }

// Symptom posts say up front which institutions they rest on, so readers see the basis before the advice.
// Names only what the post's own source list holds; no reviewer is claimed (see /editorial).
export function SourceBasis({ sources }: { sources: Source[] }) {
  const publishers = [...new Set(sources.map((s) => s.publisher?.trim()).filter((p): p is string => !!p))]
  if (!publishers.length) return null
  const shown = publishers.slice(0, 3).join('·')
  const more = publishers.length > 3 ? ` 외 ${publishers.length - 3}곳` : ''
  return (
    <p className="post__basis">
      {shown}
      {more} 자료 {sources.length}건을 확인해 정리했어요. <a href="#sources">참고 자료 보기</a> · <Link href="/editorial">편집 원칙</Link>
    </p>
  )
}
