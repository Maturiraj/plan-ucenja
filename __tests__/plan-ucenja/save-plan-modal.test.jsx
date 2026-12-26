// @vitest-environment happy-dom
import React, { useState } from 'react'
import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import SavePlanModal from '@/app/plan-ucenja/components/SavePlanModal.js?lang.jsx'

vi.mock('@/lib/supabase/client', () => ({ createClient: () => ({ auth: {} }) }))

describe('SavePlanModal', () => {
  afterEach(cleanup)
  function Okvir() {
    const [otvoren, setOtvoren] = useState(false)
    return <><button onClick={() => setOtvoren(true)}>Otvori</button>{otvoren && <SavePlanModal onSuccess={vi.fn()} onClose={() => setOtvoren(false)} />}</>
  }

  it('ima naziv, označena polja, zadržava fokus i zatvara se tipkom Escape', () => {
    render(<Okvir />)
    const okidac = screen.getByText('Otvori')
    okidac.focus()
    fireEvent.click(okidac)
    const dijalog = screen.getByRole('dialog', { name: 'Spremi plan učenja' })
    expect(document.activeElement).toBe(dijalog)
    fireEvent.click(screen.getByText('Nastavi s emailom'))
    for (const naziv of ['Ime', 'Email', 'Lozinka']) expect(screen.getByLabelText(naziv)).toBeTruthy()
    screen.getByLabelText('Zatvori').focus()
    fireEvent.keyDown(document, { key: 'Tab' })
    expect(document.activeElement).toBe(screen.getByText('Novi račun'))
    fireEvent.keyDown(document, { key: 'Tab', shiftKey: true })
    expect(document.activeElement).toBe(screen.getByLabelText('Zatvori'))
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(document.activeElement).toBe(okidac)
  })
})
