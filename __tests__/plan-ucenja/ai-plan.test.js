import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { HAIKU, SONNET } from '@/lib/ai-usage/models'
import { AI_LIMIT_MESSAGE, AI_REFUSED_MESSAGE } from '@/lib/ai-usage/messages'
import { POST } from '@/app/api/generate-study-plan/route'

const m = vi.hoisted(() => ({ reserve: vi.fn(), complete: vi.fn(), uncertain: vi.fn(), release: vi.fn() }))
vi.mock('@/lib/billing/requirePro', () => ({ requirePro: async () => null }))
vi.mock('@/lib/config/featureFlags', () => ({ isAiEndpointsEnabled: () => true }))
vi.mock('@/lib/supabase/server', () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: { id: 'u' } } }) } }) }))
vi.mock('@/lib/ai-usage/ledger', () => ({
  reserveUsage: m.reserve, completeUsage: m.complete, markUsageUncertain: m.uncertain, releaseUsage: m.release,
}))

const usage = { input_tokens: 5, output_tokens: 9 }
const odgovor = (tijelo) => vi.stubGlobal('fetch', vi.fn(async () => ({ ok: true, json: async () => ({ usage, ...tijelo }) })))
const zatrazi = (prompt) => POST(new Request('http://localhost/api/generate-study-plan', { method: 'POST', body: JSON.stringify({ prompt }) }))
const poslano = () => JSON.parse(fetch.mock.calls[0][1].body)
const limit = () => Object.assign(new Error('limit'), { code: 'AI_BUDGET_EXCEEDED' })

beforeEach(() => {
  vi.resetAllMocks()
  m.reserve.mockResolvedValue({ requestId: 'r' })
  m.uncertain.mockResolvedValue()
  odgovor({ stop_reason: 'end_turn', content: [{ type: 'thinking', thinking: '' }, { type: 'text', text: '```json\n{"dani":' }, { type: 'text', text: '[1]}\n```' }] })
})
afterEach(() => vi.unstubAllGlobals())

it('čita plan i kad odgovor počinje razmišljanjem', async () => {
  const res = await zatrazi('Tjedni plan')
  expect(await res.json()).toEqual({ plan: { dani: [1] } })
  expect(poslano()).toMatchObject({ model: HAIKU, thinking: { type: 'adaptive' }, output_config: { effort: expect.any(String) } })
  expect(m.reserve.mock.calls[0][0].maxOutputTokens).toBe(poslano().max_tokens)
  expect(m.complete).toHaveBeenCalledWith({ requestId: 'r', model: HAIKU, usage })
})

it('kad Sonnet ne stane u limit, plan slaže Haiku', async () => {
  m.reserve.mockRejectedValueOnce(limit())
  expect((await zatrazi('x'.repeat(700))).status).toBe(200)
  expect(m.reserve.mock.calls.map(([z]) => z.model)).toEqual([SONNET, HAIKU])
  expect(poslano().model).toBe(HAIKU)
})

it('potrošen limit javlja na hrvatskom i ne zove model', async () => {
  m.reserve.mockRejectedValue(limit())
  const res = await zatrazi('Tjedni plan')
  expect(res.status).toBe(429)
  expect(await res.json()).toEqual({ error: AI_LIMIT_MESSAGE, code: 'AI_BUDGET_EXCEEDED' })
  expect(fetch).not.toHaveBeenCalled()
})

it('odbijen odgovor se obračuna i javi, a ne čita kao plan', async () => {
  odgovor({ stop_reason: 'refusal', content: [] })
  const res = await zatrazi('Tjedni plan')
  expect(res.status).toBe(502)
  expect((await res.json()).error).toBe(AI_REFUSED_MESSAGE)
  expect(m.complete).toHaveBeenCalledOnce()
})
