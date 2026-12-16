import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { ArticleEnd } from '@/components/ArticleEnd'
import { areaLabel, BodyMap } from '@/components/BodyMap'
import { Breadcrumbs } from '@/components/Breadcrumbs'
import { FaqList } from '@/components/FaqList'
import { JsonLd } from '@/components/JsonLd'
import { MobileToc } from '@/components/MobileToc'
import { PickCta } from '@/components/PickCard'
import { PostList } from '@/components/PostList'
import { RichText } from '@/components/RichText'
import { SourceBasis } from '@/components/SourceBasis'
import { SummaryBox } from '@/components/SummaryBox'
import { VerdictBox } from '@/components/VerdictBox'
import { wide } from '@/lib/images'
import { blogPosting, crumbs, faqPage, graph } from '@/lib/jsonld'
import { formatDate } from '@/lib/pricing'
import { SITE_URL } from '@/lib/payload'
import { photoUrl } from '@/lib/photos'
import { isProductFreePost } from '@/lib/product-cta'
import { getPublishedPost, richTextContext } from '@/lib/queries'
import { ogPath, pageMeta } from '@/lib/seo'
import type { Category, Post } from '@/payload-types'

export const dynamic = 'force-dynamic'

type Props = { params: Promise<{ slug: string }> }

const load = cache(async (slug: string) => (await getPublishedPost(slug)) ?? notFound())

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = await load((await params).slug)
  const category = post.category as Category
  return pageMeta({
    title: post.seoTitle || post.title,
    description: post.description,
    path: `/health/${post.slug}`,
    image: post.ogImage || ogPath(post.slug),
    article: {
      publishedTime: post.publishedAt,
      modifiedTime: [post.updatedAtDisplay ?? post.updatedAt, post.publishedAt].sort().at(-1)!,
      section: typeof category === 'object' ? category.title : undefined,
    },
  })
}

// Symptom posts sit under 증상 › <area>; the rest under 건강 정보 › <category>.
const trail = (post: Post, category: Category) =>
  category.slug === 'symptom' && post.area
    ? [
        { name: '증상', path: '/symptoms' },
        { name: areaLabel(post.area) ?? post.area, path: `/symptoms/${post.area}` },
      ]
    : [
        { name: '건강 정보', path: '/health' },
        { name: category.title, path: `/health/c/${category.slug}` },
      ]

export default async function PostPage({ params }: Props) {
  const post = await load((await params).slug)
  const category = post.category as Category
  const path = `/health/${post.slug}`
  const ctx = await richTextContext([post.content])
  const hub = post.hubs?.[0]
  const related = (post.relatedPosts ?? []).filter((item): item is Post => typeof item === 'object')
  const symptom = category.slug === 'symptom' && post.area
  // Coupang placements: top, middle (before the third H2) and just before the
  // conclusion. A different issued product at each spot when the page has them;
  // research / prescription-drug posts carry no product CTA at all.
  const productFree = isProductFreePost(category.slug, post)
  const ctaPicks = productFree
    ? []
    : [...ctx.picks.values()].filter((pick) => typeof pick.link === 'object' && pick.link.url)
  const [ctaTop, ctaMid, ctaEnd] = [ctaPicks[0], ctaPicks[1], ctaPicks[2] ?? ctaPicks[0]]
  const photo = photoUrl(post.heroPhoto)
  const items = [...trail(post, category), { name: post.title, path }]
  return (
    <>
      <JsonLd
        data={graph(
          blogPosting(
            {
              title: post.title,
              description: post.description,
              image: post.ogImage || ogPath(post.slug),
              publishedAt: post.publishedAt,
              modifiedAt: [post.updatedAtDisplay ?? post.updatedAt, post.publishedAt].sort().at(-1)!,
              sources: post.sources,
            },
            `${SITE_URL}${path}`,
          ),
          crumbs(items),
          faqPage(post.faq),
        )}
      />
      <article className="section page-head post">
        <div className="frame frame--text">
          <Breadcrumbs items={items} />
          <h1>{post.title}</h1>
          <p className="post__date">
            <time dateTime={post.publishedAt}>{formatDate(post.updatedAtDisplay ?? post.publishedAt)}</time>
          </p>
          {symptom ? <SourceBasis sources={post.sources ?? []} /> : null}
          {symptom ? (
            <BodyMap active={post.area ?? undefined} list={false} />
          ) : photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img alt="" className="post__hero" fetchPriority="high" height={800} sizes="(max-width: 760px) 100vw, 720px" src={photo} srcSet={wide(photo)} width={1200} />
          ) : null}
          <SummaryBox points={post.keyPoints ?? []} />
          <PickCta label="먼저 살펴볼 제품" page="post-top" pick={ctaTop} pos={1} />
          <MobileToc />
          <RichText
            bannerSlot={`post:${post.slug}`}
            data={post.content}
            hideProducts={productFree}
            hub={hub ? `${hub.kind}-${hub.slug}` : undefined}
            midway={ctaMid ? <PickCta label="함께 살펴볼 제품" page="post-mid" pick={ctaMid} pos={2} /> : undefined}
            {...ctx}
          />
          <PickCta label="대표 제품" page="post-end" pick={ctaEnd} pos={3} />
          <VerdictBox skip={post.verdict?.skip ?? []} who={post.verdict?.who ?? []} />
          {related.length ? (
            <section className="block">
              <h2>이어서 읽을 글</h2>
              <PostList posts={related} />
            </section>
          ) : null}
          <FaqList items={post.faq ?? []} />
          <ArticleEnd path={path} pick={null} sources={post.sources} title={post.title} />
        </div>
      </article>
    </>
  )
}
