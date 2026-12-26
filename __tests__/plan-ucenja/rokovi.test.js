import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { getNextMaturaDate } from '@/lib/dashboard/helpers'
import { buildFreePlan, buildProPlan } from '@/app/plan-ucenja/lib/planGenerator'
import { PREDMETI_PLAN } from '@/app/plan-ucenja/lib/predmeti'
import { isoDatum, prviIspit, rijecTjedan, tjedniIspita, trajanjePlana } from '@/app/plan-ucenja/lib/rokovi'
import { analyzeplan } from '@/lib/hooks/useAdaptivePlan'
import { useSavePlan } from '@/lib/hooks/useSavePlan'

const upisi = vi.hoisted(() => [])
vi.mock('react', async (original) => ({ ...(await original()), useState: (v) => [v, () => {}] }))
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: (tablica) => {
      const upit = {
        update: () => upit, eq: () => upit, select: () => upit,
        insert: (redak) => { upisi.push({ tablica, redak }); return upit },
        order: () => upit, limit: () => upit, maybeSingle: async () => ({ data: null, error: null }),
        single: async () => ({ data: { id: 'plan' }, error: null }),
        then: (gotovo) => gotovo({ error: null }),
      }
      return upit
    },
  }),
}))

const SADA = new Date(2026, 11, 26, 10)
const TJEDAN = 7 * 86400000
const predmeti = ['kem', 'mat', 'hrv'].map((id) => PREDMETI_PLAN.find((p) => p.id === id))

beforeEach(() => { vi.useFakeTimers({ now: SADA }); upisi.length = 0 })
afterEach(() => vi.useRealTimers())

describe('trajanje plana', () => {
  it('pokriva razdoblje do zadnjeg ispita i kad je dulje od 20 tjedana', () => {
    const tjedana = trajanjePlana(predmeti, SADA)
    const zadnji = Math.max(...predmeti.map((p) => getNextMaturaDate(SADA, [p.id])))
    expect(tjedana).toBeGreaterThan(20)
    expect(SADA.getTime() + tjedana * TJEDAN).toBeGreaterThanOrEqual(zadnji)
  })

  it.each([['besplatni', buildFreePlan], ['PRO', buildProPlan]])('%s plan ne zadaje predmet nakon njegova ispita', (_, build) => {
    const ispiti = { kem: 5, mat: 12, hrv: 9 }
    const plan = build(predmeti, 10, 12, ispiti)
    expect(plan).toHaveLength(12)
    for (const t of plan) if (ispiti[t.predmetId]) expect(t.tjedan).toBeLessThanOrEqual(ispiti[t.predmetId])
    expect(plan.at(-2).predmetId).toBe('mat')
  })

  it('bez datuma ispita raspored ostaje isti kao prije', () => {
    expect(buildFreePlan(predmeti, 10, 3).map((t) => t.predmetId)).toEqual(['kem', 'mat', 'hrv'])
  })
})

it('spremljeni plan nosi datum prvog ispita, sve tjedne i šifre predmeta', async () => {
  const tjedana = trajanjePlana(predmeti)
  const rezultat = await useSavePlan().savePlan({ userId: 'u', selectedSubjects: predmeti, satiTjedno: 10, tjednaDoMature: tjedana, planType: 'pro' })
  expect(rezultat).toEqual({ planId: 'plan', error: null })
  const ispit = prviIspit(predmeti)
  expect(upisi[0].redak).toMatchObject({ matura_date: isoDatum(ispit), title: `Plan mature ${ispit.getFullYear()}` })
  expect(ispit > SADA).toBe(true)
  expect(upisi[1].redak).toHaveLength(tjedana)
  expect(upisi[1].redak.every((t) => ['kem', 'mat', 'hrv'].includes(t.subject_id))).toBe(true)
})

it('adaptivna analiza ne javlja hitnost mjesecima prije ispita', () => {
  const tjedni = [{ subject_id: 'mat', completed: true, created_at: SADA.toISOString() }, { subject_id: 'mat', completed: false }]
  const analiza = analyzeplan(tjedni, [predmeti[1]], 10)
  expect(analiza.tjednaLeft).toBe(tjedniIspita([predmeti[1]])['mat'])
  expect(analiza.warnings.some((w) => w.type === 'urgent')).toBe(false)
})

it('sklanja riječ tjedan', () => {
  expect([1, 3, 5, 12, 21, 23].map(rijecTjedan)).toEqual(['tjedan', 'tjedna', 'tjedana', 'tjedana', 'tjedan', 'tjedna'])
})
