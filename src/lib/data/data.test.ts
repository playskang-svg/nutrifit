import { describe, expect, it } from 'vitest'

import { normName, parseDeclared, unitsPerDay } from '../../../scripts/data/normalize.mjs'
import { estimateGlycemic } from './glycemic'
import { kcalBurned, minutesFor } from './met'
import { judge, toKeyUnit } from './score.mjs'

describe('normalize', () => {
  it('reads daily doses from MFDS intake text', () => {
    expect(unitsPerDay('1일 2회, 1회 1정(500mg)')).toEqual({ perDay: 2, unit: '정', unitWeightMg: 500 })
    expect(unitsPerDay('1일 1회 2캡슐')).toMatchObject({ perDay: 2, unit: '캡슐' })
    expect(unitsPerDay('1일 3회 1회에 1포(3g)')).toMatchObject({ perDay: 3, unit: '포', unitWeightMg: 3000 })
    expect(unitsPerDay('적당량')).toBeNull()
  })

  it('turns per-unit amounts into daily amounts', () => {
    const rows = parseDeclared('비타민D : 25μg/1일 섭취량\n칼슘 : 300mg/1,000mg', '1일 1회, 1회 2정(1,000mg)')
    expect(rows.find((r) => r.key === 'vitD_ug')).toMatchObject({ daily: 25, basis: 'day' })
    expect(rows.find((r) => r.key === 'calcium_mg')).toMatchObject({ daily: 600, basis: 'unit' })
  })

  it('does not multiply day-total-weight denominators by units per day', () => {
    // 생기일상 MN+ 패턴: 기준규격 분모 3.2g은 1일 4정 총중량이라 표시량이 곧 1일 함량입니다.
    const rows = parseDeclared('MSM : 표시량(1.5g/3.2g)\nN-아세틸글루코사민 : 표시량(0.5g/3.2g)', '1일 2회, 1회 2정')
    expect(rows[0]).toMatchObject({ daily: 1.5, basis: 'day-weight' })
    expect(rows[1]).toMatchObject({ daily: 0.5, basis: 'day-weight' })
  })

  it('still multiplies per-unit denominators by units per day', () => {
    const rows = parseDeclared('아연 : 8.5mg/500mg', '1일 1회, 1회 2캡슐')
    expect(rows[0]).toMatchObject({ daily: 17, basis: 'unit-assumed' })
  })

  it('normalizes names for matching', () => {
    expect(normName('비타민 D(콜레칼시페롤)')).toBe('비타민d콜레칼시페롤')
  })
})

describe('score', () => {
  it('converts units to the reference key unit', () => {
    expect(toKeyUnit(1000, 'IU', 'vitD_ug')).toBe(25)
    expect(toKeyUnit(1, 'g', 'calcium_mg')).toBe(1000)
  })

  it('judges totals against KDRI', () => {
    const k = { EAR: 8, RNI: 10, UL: 100 }
    expect(judge(5, k).status).toBe('low')
    expect(judge(20, k).status).toBe('ok')
    expect(judge(90, k).status).toBe('near')
    expect(judge(150, k).status).toBe('over')
    expect(judge(5, null).status).toBe('unknown')
    expect(judge(20, k).pct).toBe(200)
  })
})

describe('met', () => {
  it('uses the ACSM formula', () => {
    expect(kcalBurned(3.5, 60, 30)).toBeCloseTo(110.25)
    expect(minutesFor(110.25, 3.5, 60)).toBeCloseTo(30)
  })
})

describe('glycemic', () => {
  it('labels estimates and returns null without carbs', () => {
    expect(estimateGlycemic('미지의 음식', null, null, null)).toBeNull()
    const high = estimateGlycemic('미지의 음식', 60, 1, 5)
    expect(high?.level).toBe('high')
    expect(high?.label).toContain('추정')
    expect(estimateGlycemic('미지의 음식', 5, 2, 1)?.level).toBe('low')
  })
})
