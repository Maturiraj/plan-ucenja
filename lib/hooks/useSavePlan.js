// lib/hooks/useSavePlan.js
'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { buildFreePlan, buildProPlan } from '@/app/plan-ucenja/lib/planGenerator'
import { tjedanPlana } from '@/app/plan-ucenja/lib/kalendar'
import { odradeneTeme } from '@/app/plan-ucenja/lib/predmeti'
import { SATI_PO_TEMI } from '@/app/plan-ucenja/lib/raspored'
import { isoDatum, predstojeci, prviIspit, tjedniIspita } from '@/app/plan-ucenja/lib/rokovi'

const redakTjedna = (w, planId, userId) => ({
  plan_id:      planId,
  user_id:      userId,
  week_num:     w.tjedan,
  subject_id:   w.predmetId,
  subject_name: w.predmet,
  topic:        w.tema,
  hours:        w.sati,
  note:         w.note,
  is_remedial:  false,
  completed:    false,
})

const provjeri = ({ data, error }) => {
  if (error) throw error
  return data
}

const SADRZAJ = ['subject_id', 'subject_name', 'topic', 'hours', 'note', 'is_remedial']
const sadrzaj = (redak) => Object.fromEntries(SADRZAJ.map(k => [k, redak[k] ?? null]))

/**
 * Slobodni tjedni od tekućeg do zadnjeg ispita i, za svaki predmet, koliko ih je
 * do njegova ispita. Odrađeni tjedni se preskaču, pa novo gradivo popunjava rupe.
 */
export function slobodniTjedni(pocetakPlana, predmeti, odradeniBrojevi, sada = new Date()) {
  const tekuci = tjedanPlana(pocetakPlana, isoDatum(sada))
  const ispit = Object.fromEntries(predmeti.map(p => [p.id, tjedanPlana(pocetakPlana, isoDatum(prviIspit([p], sada)))]))
  const brojevi = []
  for (let broj = tekuci; broj <= Math.max(0, ...Object.values(ispit)); broj++) {
    if (!odradeniBrojevi.has(broj)) brojevi.push(broj)
  }
  const ispiti = Object.fromEntries(predmeti.map(p => [p.id, brojevi.filter(broj => broj <= ispit[p.id]).length]))
  return { brojevi, ispiti }
}

/**
 * Promjena predmeta ili sati u aktivnom planu. Odrađeni tjedni i njihov napredak se
 * ne diraju, a neodrađeni se slažu iznova od tekućeg tjedna, bez već odrađenih tema.
 *
 * Postojeći redci se mijenjaju na mjestu, pa se tjedan nikad ne briše prije nego
 * dobije zamjenu, a broj tjedna ostaje jedinstven. Svaka izmjena vrijedi samo za
 * redak koji je i dalje neodrađen: tjedan označen u drugoj kartici ostaje kakav je.
 */
async function izmijeniPlan(supabase, plan, { userId, selectedSubjects, satiTjedno, satiPoTemi, planType, build }) {
  const tjedni = () => supabase.from('plan_weeks')
  const stari = provjeri(await tjedni().select('*').eq('plan_id', plan.id)) ?? []
  const odradeni = stari.filter(w => w.completed)
  const neodradeni = stari.filter(w => !w.completed)

  const { brojevi, ispiti } = slobodniTjedni(plan.created_at, predstojeci(selectedSubjects), new Set(odradeni.map(w => w.week_num)))
  const zaUcenje = predstojeci(selectedSubjects).filter(p => ispiti[p.id] > 0)
  const novi = build(zaUcenje, satiTjedno, brojevi.length, ispiti, odradeneTeme(odradeni), satiPoTemi)
    .map((w, i) => ({ ...redakTjedna(w, plan.id, userId), week_num: brojevi[i] }))

  const poBroju = new Map(neodradeni.map(w => [w.week_num, w]))
  const zaIzmjenu = novi.filter(w => poBroju.has(w.week_num)).map(w => ({ stari: poBroju.get(w.week_num), novi: w }))
  const zaUpis = novi.filter(w => !poBroju.has(w.week_num))
  const zadrzani = new Set(zaIzmjenu.map(({ stari: w }) => w.id))
  const visak = neodradeni.filter(w => !zadrzani.has(w.id)).map(w => w.id)

  const promijeni = (id, redak) => tjedni().update(sadrzaj(redak)).eq('id', id).eq('completed', false)
  const obrisi = (ids) => tjedni().delete().eq('plan_id', plan.id).eq('completed', false).in('id', ids)

  let upisani = []
  try {
    if (zaUpis.length) upisani = (provjeri(await tjedni().insert(zaUpis).select('id')) ?? []).map(w => w.id)
    const ishodi = await Promise.all(zaIzmjenu.map(({ stari: w, novi: n }) => promijeni(w.id, n)))
    ishodi.forEach(provjeri)
    provjeri(await supabase.from('study_plans').update({
      subjects:       selectedSubjects,
      hours_per_week: satiTjedno,
      plan_type:      planType,
      matura_date:    isoDatum(prviIspit(selectedSubjects)),
    }).eq('id', plan.id))
  } catch (e) {
    await Promise.all(zaIzmjenu.map(({ stari: w }) => promijeni(w.id, w)))
    if (upisani.length) await obrisi(upisani)
    throw e
  }
  // Plan je već promijenjen. Ako brisanje viška ne uspije, počistit će ga sljedeća izmjena.
  if (visak.length) await obrisi(visak)
  return plan.id
}

export function useSavePlan() {
  const [saving,  setSaving]  = useState(false)
  const [error,   setError]   = useState(null)
  const [savedId, setSavedId] = useState(null)
  const supabase = createClient()

  /**
   * Spremi plan u bazu. Ako učenik već ima aktivan plan, mijenja se taj plan.
   * @param {object} opts
   * @param {string}   opts.userId           - ID korisnika (iz useAuth)
   * @param {object[]} opts.selectedSubjects  - predmeti iz planPredmet()
   * @param {number}   opts.satiTjedno
   * @param {number}   [opts.satiPoTemi]
   * @param {number}   opts.tjednaDoMature    - trajanje plana, do zadnjeg ispita odabranih predmeta
   * @param {'free'|'pro'} opts.planType
   * @returns {Promise<{planId: string|null, error: string|null}>}
   */
  const savePlan = async ({ userId, selectedSubjects: predmeti, satiTjedno, satiPoTemi = SATI_PO_TEMI, tjednaDoMature, planType = 'free' }) => {
    // study_plans nema stupac za sate po temi, pa stoje uz predmete plana.
    const selectedSubjects = predmeti.map(p => ({ ...p, satiPoTemi }))
    setSaving(true)
    setError(null)

    try {
      // userId se prosljeđuje iz komponente (useAuth) — nema auth network poziva
      if (!userId) throw new Error('Nisi prijavljen.')
      const build = planType === 'pro' ? buildProPlan : buildFreePlan

      const aktivni = provjeri(await supabase
        .from('study_plans')
        .select('id, created_at')
        .eq('user_id', userId)
        .eq('is_active', true)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle())

      let planId
      if (aktivni) {
        planId = await izmijeniPlan(supabase, aktivni, { userId, selectedSubjects, satiTjedno, satiPoTemi, planType, build })
      } else {
        const ispit = prviIspit(selectedSubjects)
        const plan = provjeri(await supabase
          .from('study_plans')
          .insert({
            user_id:        userId,
            title:          `Plan mature ${ispit.getFullYear()}`,
            subjects:       selectedSubjects,
            hours_per_week: satiTjedno,
            plan_type:      planType,
            matura_date:    isoDatum(ispit),
            is_active:      true,
          })
          .select('id')
          .single())
        const zaUcenje = predstojeci(selectedSubjects)
        const weeks = build(zaUcenje, satiTjedno, tjednaDoMature, tjedniIspita(zaUcenje), [], satiPoTemi)
        provjeri(await supabase.from('plan_weeks').insert(weeks.map(w => redakTjedna(w, plan.id, userId))))
        planId = plan.id
      }

      setSavedId(planId)
      return { planId, error: null }
    } catch (e) {
      const msg = e?.message || 'Greška pri spremanju plana.'
      setError(msg)
      return { planId: null, error: msg }
    } finally {
      setSaving(false)
    }
  }

  return { savePlan, saving, error, savedId }
}
