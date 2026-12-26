import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useSavePlan } from '@/lib/hooks/useSavePlan'
import { planPredmet } from '@/app/plan-ucenja/lib/predmeti'
import { temePredmeta } from '@/app/plan-ucenja/lib/planGenerator'

// Mala baza u memoriji: dovoljno da se vidi što nakon izmjene stvarno ostaje.
const baza = vi.hoisted(() => ({ study_plans: [], plan_weeks: [], progress_log: [], pad: null, jedinstveno: false }))
vi.mock('react', async (original) => ({ ...(await original()), useState: (v) => [v, () => {}] }))
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => ({
    from: (t) => {
      let radnja = 'select'; let tijelo; const uvjeti = []
      const izvrsi = () => {
        if (baza.pad?.(t, radnja)) return { data: null, error: new Error('pad') }
        const odgovara = r => uvjeti.every(([k, v]) => (Array.isArray(v) ? v.includes(r[k]) : r[k] === v))
        if (radnja === 'insert') {
          const redci = [tijelo].flat()
          if (t === 'plan_weeks' && baza.jedinstveno && redci.some(r => baza[t].some(x => x.week_num === r.week_num))) {
            return { data: null, error: Object.assign(new Error('duplikat'), { code: '23505' }) }
          }
          const novi = [tijelo].flat().map((r, i) => ({ id: `${t}-${baza[t].length + i}-${Math.random()}`, ...r }))
          baza[t].push(...novi)
          return { data: novi, error: null }
        }
        const pogodci = baza[t].filter(odgovara)
        if (radnja === 'delete') baza[t] = baza[t].filter(r => !odgovara(r))
        if (radnja === 'update') pogodci.forEach(r => Object.assign(r, tijelo))
        return { data: pogodci, error: null }
      }
      const jedan = async () => { const { data, error } = izvrsi(); return { data: data?.[0] ?? null, error } }
      const q = {
        select: () => q, order: () => q, limit: () => q,
        insert: (r) => { radnja = 'insert'; tijelo = r; return q },
        update: (r) => { radnja = 'update'; tijelo = r; return q },
        delete: () => { radnja = 'delete'; return q },
        eq: (k, v) => { uvjeti.push([k, v]); return q },
        in: (k, v) => { uvjeti.push([k, v]); return q },
        single: jedan, maybeSingle: jedan,
        then: (ok, ne) => Promise.resolve(izvrsi()).then(ok, ne),
      }
      return q
    },
  }),
}))

const p = (id, razina = null) => planPredmet({ id, razina })
const kemTema = temePredmeta(p('kem'))[0]
const spremi = (selectedSubjects, satiTjedno = 10) =>
  useSavePlan().savePlan({ userId: 'u', selectedSubjects, satiTjedno, tjednaDoMature: 20 })

beforeEach(() => {
  vi.useFakeTimers({ now: new Date(2027, 0, 20, 12) })
  baza.pad = null
  baza.jedinstveno = false
  baza.study_plans = [{ id: 'p', user_id: 'u', is_active: true, created_at: new Date(2027, 0, 4, 9).toISOString(), subjects: [p('kem'), p('fiz')], hours_per_week: 5 }]
  baza.plan_weeks = [
    { id: 'w1', plan_id: 'p', week_num: 1, subject_id: 'kem', topic: kemTema, completed: true, hours: 5 },
    { id: 'w2', plan_id: 'p', week_num: 2, subject_id: 'fiz', topic: 'Fizika', completed: true, hours: 5 },
    { id: 'w3', plan_id: 'p', week_num: 3, subject_id: 'kem', topic: 'Staro', completed: false, hours: 5 },
  ]
  baza.progress_log = [{ id: 'l1', week_id: 'w1' }, { id: 'l2', week_id: 'w2' }]
})
afterEach(() => vi.useRealTimers())

it('promjena predmeta mijenja isti plan i čuva odrađene tjedne i napredak', async () => {
  expect(await spremi([p('kem'), p('mat', 'B')])).toEqual({ planId: 'p', error: null })
  expect(baza.study_plans).toHaveLength(1)
  expect(baza.study_plans[0]).toMatchObject({ hours_per_week: 10, is_active: true })
  expect(baza.study_plans[0].subjects.map(s => s.id)).toEqual(['kem', 'matb'])
  expect(baza.plan_weeks.filter(w => w.completed).map(w => w.id)).toEqual(['w1', 'w2'])
  expect(baza.progress_log).toHaveLength(2)

  const novi = baza.plan_weeks.filter(w => !w.completed)
  expect(novi.some(w => w.topic === 'Staro' || w.subject_id === 'fiz')).toBe(false)
  expect(novi[0].week_num).toBe(3)
  expect(new Set(baza.plan_weeks.map(w => w.week_num)).size).toBe(baza.plan_weeks.length)
  expect(novi.filter(w => !w.topic.startsWith('Obnova')).some(w => w.topic.includes(kemTema))).toBe(false)
})

const stanje = () => JSON.stringify([baza.plan_weeks.toSorted((a, b) => a.id.localeCompare(b.id)), baza.study_plans, baza.progress_log])
const jednom = (tablica, radnja, koji = 1) => { let n = 0; return (t, r) => t === tablica && r === radnja && ++n === koji }

it.each([
  ['upis novih tjedana', () => jednom('plan_weeks', 'insert'), false],
  ['izmjena plana', () => jednom('study_plans', 'update'), false],
  ['uz jedinstveni indeks: brisanje starih', () => jednom('plan_weeks', 'delete'), true],
  ['uz jedinstveni indeks: ponovni upis', () => jednom('plan_weeks', 'insert', 2), true],
  ['uz jedinstveni indeks: izmjena plana', () => jednom('study_plans', 'update'), true],
])('pad koraka „%s“ vraća raspored i napredak točno kakvi su bili', async (_, pad, jedinstveno) => {
  baza.jedinstveno = jedinstveno
  const prije = stanje()
  baza.pad = pad()
  const { planId, error } = await spremi([p('mat', 'A')])
  expect({ planId, error }).toEqual({ planId: null, error: 'pad' })
  expect(stanje()).toBe(prije)
})

it('prekid veze nakon upisa ne briše ništa staro', async () => {
  let upisano = false
  baza.pad = (t, r) => { if (upisano) return true; if (t === 'plan_weeks' && r === 'insert') upisano = true; return false }
  await spremi([p('mat', 'A')])
  expect(['w1', 'w2', 'w3'].every(id => baza.plan_weeks.some(w => w.id === id))).toBe(true)
  expect(baza.progress_log).toHaveLength(2)
})

it('radi i kad baza ne dopušta dva retka s istim tjednom', async () => {
  baza.jedinstveno = true
  expect((await spremi([p('kem'), p('mat', 'B')])).error).toBeNull()
  expect(baza.plan_weeks.filter(w => w.completed).map(w => w.id)).toEqual(['w1', 'w2'])
  expect(baza.plan_weeks.some(w => w.id === 'w3')).toBe(false)
})

it('predmet s prošlim ispitom ne razvlači plan na iduću godinu', async () => {
  vi.setSystemTime(new Date(2027, 5, 10, 12))
  await spremi([p('kem'), p('mat', 'A')])
  const novi = baza.plan_weeks.filter(w => !w.completed)
  expect(novi.length).toBeLessThan(5)
  expect(novi.some(w => w.subject_id === 'kem')).toBe(false)
})
