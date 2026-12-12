import React from 'react'

import type { AffiliateLink } from '@/payload-types'

// GA4 affiliate_click attributes, same shape as the data-page cards in Blocks.tsx;
// Chrome.tsx listens for a[data-aff] clicks site-wide.
export type AffAttrs = { slug: string; page?: string; pos?: number; product?: string }

// Direct to link.coupang.com: a click must still work when the Worker is over its CPU limit.
export function AffiliateAnchor({
  link,
  className,
  aff,
  children,
}: {
  link: number | AffiliateLink
  className?: string
  aff?: AffAttrs
  children: React.ReactNode
}) {
  if (typeof link !== 'object') return null
  return (
    <a
      className={className}
      data-aff={aff?.slug}
      data-aff-page={aff?.page}
      data-aff-pos={aff?.pos}
      data-aff-product={aff ? (aff.product ?? '') : undefined}
      href={link.url}
      rel="sponsored nofollow noopener"
      target="_blank"
    >
      {children}
    </a>
  )
}
