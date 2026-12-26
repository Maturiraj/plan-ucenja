// @vitest-environment happy-dom
import React from 'react'
import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import Plan from '@/app/plan-ucenja/page.js?lang.jsx'

const stanje = vi.hoisted(() => ({ isPaid: false, savePlan: vi.fn() }))
vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
vi.mock('@/lib/hooks/useAuth', () => {
  const user = { id: 'u' }
  return { useAuth: () => ({ user, loading: false, isPaid: stanje.isPaid, isPro: false }) }
})
vi.mock('@/lib/hooks/useSavePlan', () => ({ useSavePlan: () => ({ savePlan: stanje.savePlan, saving: false }) }))
vi.mock('@/lib/hooks/usePageTracking', () => ({ usePageTracking: vi.fn() }))
vi.mock('@/app/plan-ucenja/components/SavePlanModal', () => ({ default: () => null }))
vi.mock('@/app/plan-ucenja/components/CelebrationSplash', () => ({ default: () => null }))
vi.mock('@/app/plan-ucenja/components/ProUpsellModal', () => ({ default: () => null }))

describe('spremanje plana', () => {
  beforeEach(() => {
    stanje.savePlan.mockReset()
    localStorage.setItem('maturiraj_pending_save', '1')
    localStorage.setItem('maturiraj_pending_plan', JSON.stringify({ selPredmeti: ['hrv'], satiTjedno: 8, planMode: 'free' }))
  })
  afterEach(() => { cleanup(); localStorage.clear() })
  const otvori = async () => { 
    await act(async () => { render(<Plan />) })
    await act(async () => { await new Promise(r => setTimeout(r, 20)) })
  }

  it('bez prava pokazuje poruku i gumb, bez sirove adrese u tekstu', async () => {
    stanje.isPaid = false
    await otvori()
    const poruka = screen.getByRole('alert')
    expect(poruka.textContent).not.toContain('/pro')
    expect(screen.getByRole('link', { name: 'Pogledaj Standard plan' }).getAttribute('href')).toBe('/pro?plan=starter&from=plan-ucenja')
    expect(stanje.savePlan).not.toHaveBeenCalled()
  })

  it('kvar pri spremanju ne prikazuje tehničku poruku baze', async () => {
    stanje.isPaid = true
    stanje.savePlan.mockResolvedValue({ error: 'relation study_plans violates policy' })
    await otvori()
    expect(screen.getByRole('alert').textContent).toBe('Plan nije spremljen. Provjeri vezu i pokušaj ponovno.')
    expect(screen.queryByRole('link', { name: 'Pogledaj Standard plan' })).toBeNull()
  })
})
