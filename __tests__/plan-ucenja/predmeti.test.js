import { describe, expect, it } from 'vitest'
import { DISCERE_SUBJECTS } from '@/lib/discere/subject-registry'
import { odradeneTeme, bezRazine, izborIzPlana, izZapisa, jeIzabrano, KATALOG, planPredmet, tjedniPredmeta, uZapis } from '@/app/plan-ucenja/lib/predmeti'
import { buildFreePlan, buildProPlan, izvedivost, temePredmeta, TJEDNI_SADRZAJ } from '@/app/plan-ucenja/lib/planGenerator'
import { SATI_PO_TEMI, temaTjedno } from '@/app/plan-ucenja/lib/raspored'

const p = (id, razina = null) => planPredmet({ id, razina })

describe('izbor predmeta', () => {
  it('popis dolazi iz zajedničkog registra i svaki predmet ima gradivo', () => {
    expect(KATALOG.map(x => x.id)).toEqual(DISCERE_SUBJECTS.map(x => x.id))
    for (const { id, razine } of KATALOG) for (const razina of razine.length ? razine : [null]) {
      const predmet = p(id, razina)
      expect(TJEDNI_SADRZAJ[predmet.id] ?? TJEDNI_SADRZAJ[predmet.predmet], predmet.name).toBeTruthy()
    }
  })

  it('zapis čuva razinu, a šifru predmeta ostavlja čitljivom starom kodu', () => {
    const izbor = [{ id: 'hrv', razina: null }, { id: 'mat', razina: 'B' }, { id: 'nje', razina: 'A' }]
    expect(uZapis(izbor)).toEqual(['hrv', 'mat', 'mat:B', 'nje', 'nje:A'])
    expect(izZapisa(uZapis(izbor))).toEqual(izbor)
    expect(izZapisa(['hrv', 'mat', 'xyz', null])).toEqual([{ id: 'hrv', razina: null }, { id: 'mat', razina: null }])
    expect(izZapisa(null)).toEqual([])
  })

  it('čita planove spremljene prije ove izmjene', () => {
    expect(izborIzPlana([{ id: 'matb' }, { id: 'eng_a' }, { id: 'mat' }, { id: 'nje' }, 'kem'])).toEqual([
      { id: 'mat', razina: 'A' }, { id: 'eng', razina: 'A' }, { id: 'nje', razina: null }, { id: 'kem', razina: null },
    ])
  })

  it('traži razinu samo gdje postoji, a sam hrvatski nije izbor', () => {
    expect(bezRazine([{ id: 'mat', razina: null }, { id: 'kem', razina: null }, { id: 'eng', razina: 'A' }])).toEqual(['Matematika'])
    expect(jeIzabrano([{ id: 'hrv' }])).toBe(false)
    expect(jeIzabrano([{ id: 'hrv' }, { id: 'kem' }])).toBe(true)
  })

  it('prikazuje samo tjedne odabranih predmeta', () => {
    const w = (subject_id, subject_name = subject_id) => ({ subject_id, subject_name })
    const tjedni = [w('matb'), w('kem'), w('Svi predmeti'), w('Fizika + korekcija'), w('Kemija + korekcija')]
    expect(tjedniPredmeta(tjedni, [p('mat', 'A'), p('kem')]).map(x => x.subject_id)).toEqual(['matb', 'kem', 'Svi predmeti', 'Kemija + korekcija'])
    expect(tjedniPredmeta(tjedni, null)).toHaveLength(5)
  })
})

describe('raspodjela unutar zadanih sati', () => {
  const predmeti = [p('hrv'), p('mat', 'A'), p('eng', 'B'), p('kem'), p('fiz')]
  const ispiti = { hrv: 25, mat: 26, eng_b: 25, kem: 23, fiz: 24 }
  const nove = plan => plan.filter(t => !t.tema.startsWith('Obnova') && t.predmetId !== 'Svi predmeti')

  it.each([['besplatni', buildFreePlan], ['PRO', buildProPlan]])('%s: nijedan tjedan ne prelazi zadane sate', (_, build) => {
    for (const sati of [5, 8, 10, 15, 20]) {
      const plan = build(predmeti, sati, 26, ispiti)
      expect(plan).toHaveLength(26)
      expect(plan.every(t => t.sati <= sati)).toBe(true)
      expect(temaTjedno(sati) * SATI_PO_TEMI).toBeLessThanOrEqual(sati)
    }
  })

  it('kad stane, svaka tema svih predmeta je u planu prije svojeg ispita', () => {
    const provjera = izvedivost(predmeti, 10, 26, ispiti)
    expect(provjera).toMatchObject({ stane: true, visak: [], potrebnoSati: null })
    const plan = buildFreePlan(predmeti, 10, 26, ispiti)
    for (const predmet of predmeti) for (const tema of temePredmeta(predmet)) {
      const tjedan = nove(plan).find(t => t.tema.includes(tema))
      expect(tjedan, `${predmet.name}: ${tema}`).toBeTruthy()
      expect(tjedan.tjedan).toBeLessThan(ispiti[predmet.id])
    }
  })

  it('kad ne stane, kaže koliko fali i uz koliko sati bi stalo', () => {
    const provjera = izvedivost(predmeti, 5, 26, ispiti)
    expect(provjera.stane).toBe(false)
    expect(provjera.rasporedeno + provjera.visak.reduce((z, x) => z + x.tema, 0)).toBe(provjera.ukupno)
    expect(provjera.potrebnoSati).toBeGreaterThan(5)
    expect(izvedivost(predmeti, provjera.potrebnoSati, 26, ispiti).stane).toBe(true)
    expect(izvedivost(predmeti, provjera.potrebnoSati - 1, 26, ispiti).stane).toBe(false)
  })

  it('kad ne pomaže ni 20 sati, to i kaže', () => {
    expect(izvedivost(predmeti, 20, 2, { hrv: 2, mat: 2, eng_b: 2, kem: 2, fiz: 2 })).toMatchObject({ stane: false, potrebnoSati: null })
  })

  it('odrađene teme se ne zadaju ponovno', () => {
    const [prva, druga] = temePredmeta(p('kem'))
    const plan = buildFreePlan([p('kem')], 5, 8, { kem: 20 }, [{ predmet: 'kem', tema: prva }])
    expect(nove(plan)[0].tema).toBe(druga)
    expect(nove(plan).some(t => t.tema.includes(prva))).toBe(false)
  })

  it('učenik može promijeniti procjenu sati po temi', () => {
    const uz = (h) => izvedivost(predmeti, 8, 26, ispiti, [], false, h)
    expect(uz(4).rasporedeno).toBeLessThanOrEqual(uz(3).rasporedeno)
    expect(uz(3).rasporedeno).toBeLessThan(uz(2).rasporedeno)
    expect(uz(undefined)).toEqual(uz(SATI_PO_TEMI))
  })

  it('ista tema drugog predmeta i analiza slabih točaka ne računaju se kao odrađene', () => {
    const [prva, druga] = temePredmeta(p('kem'))
    const [fizika] = temePredmeta(p('fiz'))
    expect(odradeneTeme([
      { subject_id: 'kem', topic: `${prva} · Uz to Fizika: ${fizika}` },
      { subject_id: 'kem', topic: `Analiza slabih točaka: ${druga}` },
      { subject_id: 'matb', topic: 'Skupovi — prioritetni fokus' }, { subject_id: 'kem', topic: null },
    ])).toEqual(expect.arrayContaining([{ predmet: 'kem', tema: prva }, { predmet: 'fiz', tema: fizika }, { predmet: 'mat', tema: 'Skupovi' }]))
    const zajednicka = temePredmeta(p('fiz')).at(-1)
    const plan = buildFreePlan([p('fiz')], 20, 8, { fiz: 20 }, [{ predmet: 'kem', tema: zajednicka }, ...odradeneTeme([{ subject_id: 'kem', topic: `Analiza slabih točaka: ${druga}` }])])
    expect(plan.some(t => t.tema.includes(zajednicka))).toBe(true)
    expect(buildFreePlan([p('kem')], 20, 8, { kem: 20 }, odradeneTeme([{ subject_id: 'kem', topic: `Analiza slabih točaka: ${druga}` }]))[0].tema).toContain(druga)
  })
})
