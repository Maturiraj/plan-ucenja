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
          if (redci.some(r => r.id && baza[t].some(x => x.id === r.id))) return { data: null, error: Object.assign(new Error('duplikat ključa'), { code: '23505' }) }
          const novi = [tijelo].flat().map((r, i) => ({ id: `${t}-${baza[t].length + i}-${Math.random()}`, ...r }))
          baza[t].push(...novi)
          return { data: novi, error: null }
        }
        const pogodci = baza[t].filter(odgovara)
        if (radnja === 'delete') baza[t] = baza[t].filter(r => !odgovara(r))
        if (radnja === 'update') pogodci.forEach(r => Object.assign(r, tijelo))
        return { data: structuredClone(pogodci), error: null }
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
  // Kao select('*'): svaki redak nosi sve stupce.
  baza.plan_weeks = baza.plan_weeks.map(w => ({ subject_name: w.subject_id, note: 'n', is_remedial: false, ...w }))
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

const stanje = () => structuredClone([baza.plan_weeks.toSorted((a, b) => a.id.localeCompare(b.id)), baza.study_plans, baza.progress_log])
const jednom = (tablica, radnja) => { let n = 0; return (t, r) => t === tablica && r === radnja && ++n === 1 }

it.each([
  ['upis novih tjedana', () => jednom('plan_weeks', 'insert')],
  ['izmjena postojećeg tjedna', () => jednom('plan_weeks', 'update')],
  ['izmjena plana', () => jednom('study_plans', 'update')],
])('pad koraka „%s“ vraća raspored i napredak točno kakvi su bili', async (_, pad) => {
  for (const jedinstveno of [false, true]) {
    baza.jedinstveno = jedinstveno
    const prije = stanje()
    baza.pad = pad()
    expect(await spremi([p('mat', 'A')])).toEqual({ planId: null, error: 'pad' })
    expect(stanje()).toEqual(prije)
  }
})

const redovni = () => baza.plan_weeks.map(w => w.week_num).sort((a, b) => a - b)

it('prekid veze u bilo kojem trenutku ostavlja sve tjedne i odrađeno', async () => {
  const pocetno = structuredClone([baza.plan_weeks, baza.study_plans])
  for (let k = 1; k <= 30; k++) {
    ;[baza.plan_weeks, baza.study_plans] = structuredClone(pocetno)
    baza.jedinstveno = k % 2 === 0
    let n = 0
    baza.pad = () => ++n >= k
    await spremi([p('mat', 'A')])
    baza.pad = null
    expect(baza.plan_weeks.filter(w => w.completed)).toEqual(pocetno[0].filter(w => w.completed))
    expect(baza.plan_weeks.some(w => w.id === 'w3')).toBe(true)
    expect((await spremi([p('mat', 'A')])).error).toBeNull()
    expect(new Set(redovni()).size).toBe(redovni().length)
  }
})

it('tjedan označen u drugoj kartici usred izmjene ostaje kakav je', async () => {
  baza.pad = (t, r) => {
    if (t === 'plan_weeks' && r === 'insert') baza.plan_weeks.find(w => w.id === 'w3').completed = true
    return false
  }
  expect((await spremi([p('mat', 'A')])).error).toBeNull()
  expect(baza.plan_weeks.find(w => w.id === 'w3')).toMatchObject({ completed: true, topic: 'Staro', subject_id: 'kem' })
})

it('višak označen kao odrađen usred izmjene se ne briše', async () => {
  baza.plan_weeks.push({ ...baza.plan_weeks[2], id: 'w60', week_num: 60 })
  baza.pad = (t, r) => {
    if (t === 'plan_weeks' && r === 'insert') baza.plan_weeks.find(w => w.id === 'w60').completed = true
    return false
  }
  await spremi([p('mat', 'A')])
  expect(baza.plan_weeks.find(w => w.id === 'w60')).toMatchObject({ completed: true, topic: 'Staro' })
})

it('unaprijed odrađen tjedan ne ostavlja rupu', async () => {
  baza.plan_weeks.push({ id: 'w12', plan_id: 'p', week_num: 12, subject_id: 'kem', topic: 'Unaprijed', completed: true, hours: 5 })
  await spremi([p('kem'), p('mat', 'A')])
  const brojevi = redovni()
  expect(brojevi).toEqual(brojevi.map((_, i) => i + 1))
  expect(baza.plan_weeks.filter(w => w.week_num === 12).map(w => w.id)).toEqual(['w12'])
})

it('izmjena u lipnju nakon odrađenog tekućeg tjedna ne slaže plan za iduću godinu', async () => {
  vi.setSystemTime(new Date(2027, 5, 14, 12))
  baza.plan_weeks.push({ id: 'w24', plan_id: 'p', week_num: 24, subject_id: 'hrv', topic: 'X', completed: true, hours: 5 })
  expect((await spremi([p('hrv'), p('mat', 'A'), p('eng', 'B'), p('fiz')])).error).toBeNull()
  const novi = baza.plan_weeks.filter(w => !w.completed)
  expect(novi.length).toBeGreaterThan(0)
  expect(novi.length).toBeLessThan(4)
  expect(novi.some(w => ['hrv', 'fiz'].includes(w.subject_id))).toBe(false)
})

it('višak iz ranije prekinute izmjene nestaje sljedećom izmjenom', async () => {
  baza.plan_weeks.push({ id: 'w3b', plan_id: 'p', week_num: 3, subject_id: 'kem', topic: 'Višak', completed: false, hours: 5 })
  await spremi([p('kem')])
  expect(redovni().filter(n => n === 3)).toHaveLength(1)
})

it('radi i kad baza ne dopušta dva retka s istim tjednom', async () => {
  baza.jedinstveno = true
  expect((await spremi([p('kem'), p('mat', 'B')])).error).toBeNull()
  expect(baza.plan_weeks.filter(w => w.completed).map(w => w.id)).toEqual(['w1', 'w2'])
  expect(baza.plan_weeks.find(w => w.id === 'w3').topic).not.toBe('Staro')
})

it('predmet s prošlim ispitom ne razvlači plan na iduću godinu', async () => {
  vi.setSystemTime(new Date(2027, 5, 10, 12))
  await spremi([p('kem'), p('mat', 'A')])
  const novi = baza.plan_weeks.filter(w => !w.completed)
  expect(novi.length).toBeLessThan(5)
  expect(novi.some(w => w.subject_id === 'kem')).toBe(false)
})
