import { describe, expect, it } from 'vitest'

import { stripWithdrawnClaims, withdrawnNotice, type Withdrawn } from './products'

const lingzhi: Withdrawn = { code: '2-48', name: '영지버섯 자실체 추출물', notice: '식약처 고시 제2026-43호', date: '2026-06-11', effective: '2027-01-01', match: '영지버섯자실체추출물' }

describe('withdrawn ingredients (고시 제2026-43호)', () => {
  it('drops only the withdrawn ingredient claim block', () => {
    const text = '[영지버섯자실체추출물 제품]①혈행개선\n[베타카로틴]①어두운 곳에서 시각 적응을 위해 필요'
    expect(stripWithdrawnClaims(text, [lingzhi])).toBe('[베타카로틴]①어두운 곳에서 시각 적응을 위해 필요')
  })
  it('keeps a different mushroom ingredient (균사체, 개별인정)', () => {
    const text = '[영지버섯균사체추출분말(기능성인정원료 제2024-8호)]\n  (국문) 면역기능 증진에 도움을 줄 수 있음'
    expect(stripWithdrawnClaims(text, [lingzhi])).toBe(text.trim())
  })
  it('leaves text alone without withdrawn entries', () => {
    expect(stripWithdrawnClaims('[아연]①정상적인 면역기능에 필요', [])).toBe('[아연]①정상적인 면역기능에 필요')
  })
  it('states the notice number, date and effective date', () => {
    const t = withdrawnNotice(lingzhi)
    expect(t.title).toContain('2026.6.11 고시로 기능성 원료에서 삭제')
    expect(t.detail).toContain('제2026-43호')
    expect(t.detail).toContain('2027.1.1 시행')
  })
})