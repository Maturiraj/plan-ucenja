// @vitest-environment happy-dom
import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { kalendarPlana, tjedanPlana } from '@/app/plan-ucenja/lib/kalendar'
import PlanDashboard from '@/app/plan-ucenja/dashboard/page.js?lang.jsx'

const baza = vi.hoisted(() => ({ tablice: {}, pozivi: [], greska: null }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/hooks/useAuth', () => {
  const auth = { user: { id: 'u' }, isPro: false, isPaid: false, loading: false }
  return { useAuth: () => auth }
})
vi.mock('@/app/plan-ucenja/dashboard/components/DailyLogWidget', () => ({ default: () => null }))
vi.mock('@/app/plan-ucenja/dashboard/components/AdaptiveToast', () => ({
  default: ({ toasts }) => <div>{toasts.map(t => <p key={t.id}>{t.message}</p>)}</div>,
}))
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: (tablica) => {
      const p = { tablica, radnja: 'select', filtri: {} }
      const odgovor = () => {
        if (p.radnja !== 'select') baza.pozivi.push(p)
        return { data: p.radnja === 'update' && baza.bezPogotka ? [] : baza.tablice[tablica] ?? null, error: p.radnja === 'update' ? baza.greska : null }
      }
      const upit = {
        select: () => upit, order: () => upit, limit: () => upit, gte: () => upit,
        update: (redak) => { p.radnja = 'update'; p.redak = redak; return upit },
        insert: (redak) => { p.radnja = 'insert'; p.redak = redak; return upit },
        delete: () => { p.radnja = 'delete'; return upit },
        eq: (k, v) => { p.filtri[k] = v; return upit },
        single: async () => odgovor(), maybeSingle: async () => odgovor(),
        then: (ok, ne) => Promise.resolve(odgovor()).then(ok, ne),
      }
      return upit
    },
  }),
}))

const PLAN = { id: 'p', title: 'Plan', created_at: new Date(2027, 0, 4, 9).toISOString(), hours_per_week: 5, subjects: [{ id: 'mat', name: 'Matematika', tezina: 1 }, { id: 'kem', name: 'Kemija', tezina: 1 }] }
const TJEDNI = [
  { id: 'w1', week_num: 1, subject_id: 'mat', subject_name: 'Matematika', topic: 'Skupovi', hours: 3, completed: true, completed_at: '2027-01-05T10:00:00Z' },
  { id: 'w2', week_num: 2, subject_id: 'kem', subject_name: 'Kemija', topic: 'Kiseline', hours: 3, completed: false },
]

describe('kalendarPlana', () => {
  it('današnji dan pripada tjednu po datumu spremanja plana, ne prvom tjednu', () => {
    const [red] = kalendarPlana(PLAN, TJEDNI, new Date(2027, 0, 13, 12))
    expect(red.broj).toBe(2)
    expect(red.tjedan.id).toBe('w2')
    expect(red.dani).toEqual(['2027-01-11', '2027-01-12', '2027-01-13', '2027-01-14', '2027-01-15', '2027-01-16', '2027-01-17'])
  })

  it('svih sedam dana dijeli isti tjedan, a granica je u ponoć', () => {
    expect(tjedanPlana(PLAN.created_at, '2027-01-10')).toBe(1)
    expect(tjedanPlana(PLAN.created_at, '2027-01-11')).toBe(2)
  })

  it('proljetni pomak sata ne dodaje i ne preskače dan', () => {
    const dani = kalendarPlana(PLAN, TJEDNI, new Date(2027, 2, 27, 23, 30)).flatMap(r => r.dani)
    expect(dani).toContain('2027-03-28')
    expect(new Set(dani).size).toBe(28)
  })

  it('nakon zadnjeg tjedna plana dani ostaju prazni', () => {
    expect(kalendarPlana(PLAN, TJEDNI, new Date(2027, 5, 1)).every(r => r.tjedan === null)).toBe(true)
  })
})

describe('odznačavanje tjedna', () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: new Date(2027, 0, 13, 12), toFake: ['Date'] })
    baza.pozivi.length = 0
    baza.greska = null
    baza.tablice = { study_plans: PLAN, plan_weeks: TJEDNI, progress_log: [{ id: 'l1', week_id: 'w1', logged_date: '2027-01-13', hours_spent: 3 }] }
  })
  afterEach(() => { cleanup(); vi.useRealTimers() })

  it('briše pripadajući zapis napretka', async () => {
    await act(async () => { render(<PlanDashboard />) })
    await act(async () => { fireEvent.click(screen.getByText('poništi')) })
    const brisanje = baza.pozivi.filter(p => p.radnja === 'delete')
    expect(brisanje).toEqual([expect.objectContaining({ tablica: 'progress_log', filtri: { user_id: 'u', week_id: 'w1' } })])
  })

  it('kad spremanje ne uspije, tjedan ostaje označen i zapis se ne dira', async () => {
    baza.greska = { message: 'x' }
    await act(async () => { render(<PlanDashboard />) })
    await act(async () => { fireEvent.click(screen.getByText('poništi')) })
    expect(baza.pozivi.some(p => p.tablica === 'progress_log')).toBe(false)
    expect(screen.getByText('poništi')).toBeTruthy()
    expect(screen.getByText('Promjena nije spremljena. Pokušaj ponovno.')).toBeTruthy()
  })

  it('tjedan iz zastarjele kartice se ne bilježi kao odrađen', async () => {
    baza.bezPogotka = true
    await act(async () => { render(<PlanDashboard />) })
    await act(async () => { fireEvent.click(screen.getByText('poništi')) })
    baza.bezPogotka = false
    expect(baza.pozivi.some(p => p.tablica === 'progress_log')).toBe(false)
    expect(screen.getByText(/Plan je u međuvremenu promijenjen/)).toBeTruthy()
  })

  it('i besplatni korisnik vidi streak, a predviđanje ostaje PRO', async () => {
    await act(async () => { render(<PlanDashboard />) })
    expect(screen.getByText('dana za redom').previousSibling.textContent).toBe('1')
    expect(screen.queryByText('Povećaj tempo', { exact: false })).toBeNull()
    expect(screen.queryByText('Cilj:', { exact: false })).toBeNull()
  })

  it('riješen ispit produljuje streak, a jučerašnji niz vrijedi do kraja dana', async () => {
    baza.tablice.progress_log = [{ id: 'l1', week_id: 'w1', logged_date: '2027-01-11', hours_spent: 3 }]
    baza.tablice.sim_progress = [{ created_at: new Date(2027, 0, 12, 20).toISOString() }]
    await act(async () => { render(<PlanDashboard />) })
    expect(screen.getByText('dana za redom').previousSibling.textContent).toBe('2')
  })

  it('ispit se broji i u planu bez ijednog označenog tjedna', async () => {
    baza.tablice.plan_weeks = TJEDNI.map(t => ({ ...t, completed: false }))
    baza.tablice.progress_log = []
    baza.tablice.sim_progress = [{ created_at: new Date(2027, 0, 13, 9).toISOString() }]
    await act(async () => { render(<PlanDashboard />) })
    expect(screen.getByText('dana za redom').previousSibling.textContent).toBe('1')
  })
})
