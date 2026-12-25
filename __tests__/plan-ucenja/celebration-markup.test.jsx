import React from 'react'
import { renderToString } from 'react-dom/server'
import { afterEach, expect, it, vi } from 'vitest'
import CelebrationSplash from '@/app/plan-ucenja/components/CelebrationSplash.js?lang.jsx'

vi.mock('next/navigation', () => ({ useRouter: () => ({ push: vi.fn() }) }))
afterEach(() => { vi.restoreAllMocks() })

it('keeps celebration markup stable between server and client rendering', () => {
  const random = vi.spyOn(Math, 'random').mockReturnValue(0.1)
  const server = renderToString(<CelebrationSplash />)
  random.mockReturnValue(0.9)
  expect(renderToString(<CelebrationSplash />)).toBe(server)
})
