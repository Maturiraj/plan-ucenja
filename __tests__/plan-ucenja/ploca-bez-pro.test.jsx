// @vitest-environment happy-dom
import React from 'react'
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import PlanDashboard from '@/app/plan-ucenja/dashboard/page.js?lang.jsx'

const baza = vi.hoisted(() => ({ tablice: {} }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/hooks/useAuth', () => {
  const auth = { user: { id: 'u' }, isPro: false, isPaid: false, loading: false }
  return { useAuth: () => auth }
})
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: (tablica) => {
      const odgovor = () => ({ data: baza.tablice[tablica] ?? [], error: null })
      const upit = {
        select: () => upit, eq: () => upit, order: () => upit, limit: () => upit, gte: () => upit,
        single: async () => odgovor(), maybeSingle: async () => odgovor(),
        then: (ok, ne) => Promise.resolve(odgovor()).then(ok, ne),
      }
      return upit
    },
  }),
}))
vi.mock('@/app/plan-ucenja/dashboard/components/DailyLogWidget', () => ({ default: () => null }))
vi.mock('@/app/plan-ucenja/dashboard/components/AdaptiveToast', () => ({ default: () => null }))
afterEach(() => { cleanup(); vi.restoreAllMocks() })

const tjedan = (week_num, topic, completed = false) =>
  ({ id: `w${week_num}`, week_num, subject_id: 'mat', subject_name: 'Matematika', topic, hours: 3, completed })
const otvori = async (tjedni = [tjedan(1, 'Skupovi')]) => {
  baza.tablice = {
    study_plans: { id: 'p', title: 'Plan', created_at: new Date().toISOString(), hours_per_week: 5, subjects: [{ id: 'mat', name: 'Matematika' }] },
    plan_weeks: tjedni,
  }
  let prikaz
  await act(async () => { prikaz = render(<PlanDashboard />) })
  return prikaz.container
}
const kartica = (naslov) => screen.getByText(naslov).parentElement

it('besplatni račun iza zamućenja nema izmišljeno predviđanje ni slaba mjesta', async () => {
  await otvori()
  expect(kartica('Predviđanje').textContent).not.toMatch(/\d/)
  expect(kartica('Tvoja slaba mjesta').textContent).not.toMatch(/\d|Integrali|Vjerojatnost|Kompleksni/)
})

it('analiza po predmetima iza zamućenja nema postotaka', async () => {
  const container = await otvori()
  fireEvent.click(screen.getByRole('button', { name: /Predmeti/ }))
  expect(screen.getByText('Napredak po predmetima')).toBeTruthy()
  expect(container.textContent).not.toMatch(/(70|45|88|30)%/)
})

it('heatmapa iza zamućenja je prazna i ne koristi slučajne vrijednosti', async () => {
  await otvori()
  const slucajno = vi.spyOn(Math, 'random')
  fireEvent.click(screen.getByRole('button', { name: /Aktivnost/ }))
  const polja = [...screen.getByText('Heatmapa učenja').parentElement.nextElementSibling.querySelectorAll(':scope > div > div > div')]
  expect(polja).toHaveLength(56)
  expect(new Set(polja.map(p => p.style.background)).size).toBe(1)
  expect(slucajno).not.toHaveBeenCalled()
})

it('sljedeći milestone bez simulacije je prvi nedovršeni tjedan', async () => {
  await otvori([tjedan(1, 'Skupovi', true), tjedan(2, 'Potencije'), tjedan(3, 'Vektori')])
  const milestone = kartica('SLJEDEĆI MILESTONE').textContent
  expect(milestone).toContain('Potencije')
  expect(milestone).not.toContain('Vektori')
})
