// lib/hooks/useSavePlan.js
'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { buildFreePlan, buildProPlan } from '@/app/plan-ucenja/lib/planGenerator'
import { pocetakTjedna, tjedanPlana } from '@/app/plan-ucenja/lib/kalendar'
import { SATI_PO_TEMI } from '@/app/plan-ucenja/lib/raspored'
import { isoDatum, predstojeci, prviIspit, tjedniIspita, trajanjePlana } from '@/app/plan-ucenja/lib/rokovi'

const JEDINSTVENOST = '23505'

const redakTjedna = (w, planId, userId, pomak = 0) => ({
  plan_id:      planId,
  user_id:      userId,
  week_num:     w.tjedan + pomak,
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

/**
 * Promjena predmeta ili sati u aktivnom planu. Odrađeni tjedni i njihov napredak
 * ostaju, a neodrađeni se slažu iznova od tekućeg tjedna, bez već odrađenih tema.
 */
async function izmijeniPlan(supabase, plan, { userId, selectedSubjects, satiTjedno, satiPoTemi, planType, build }) {
  const stari = provjeri(await supabase.from('plan_weeks').select('*').eq('plan_id', plan.id)) ?? []
  const odradeni = stari.filter(w => w.completed)
  const neodradeni = stari.filter(w => !w.completed)

  const tekuci = tjedanPlana(plan.created_at, isoDatum(new Date()))
  const pomak = Math.max(tekuci, ...odradeni.map(w => w.week_num + 1)) - 1
  const od = pocetakTjedna(plan.created_at, pomak + 1)
  const zaUcenje = predstojeci(selectedSubjects)
  const novi = build(
    zaUcenje, satiTjedno, trajanjePlana(zaUcenje, od), tjedniIspita(zaUcenje, od),
    odradeni.map(w => w.topic ?? ''), satiPoTemi,
  ).map(w => redakTjedna(w, plan.id, userId, pomak))

  const izmjena = {
    subjects:       selectedSubjects,
    hours_per_week: satiTjedno,
    plan_type:      planType,
    matura_date:    isoDatum(prviIspit(selectedSubjects)),
  }
  const stariId = neodradeni.map(w => w.id)
  const upisi = (redci) => supabase.from('plan_weeks').insert(redci).select('id')
  const obrisi = (ids) => supabase.from('plan_weeks').delete().eq('plan_id', plan.id).eq('completed', false).in('id', ids)

  // Prvo se upisuje novo, a staro briše tek na kraju. Prekid usput može ostaviti
  // višak neodrađenih tjedana, ali nikad ne ostavlja učenika bez rasporeda.
  // Odrađeni tjedni se ne diraju ni u jednom koraku.
  const upis = await upisi(novi)
  if (upis.error?.code === JEDINSTVENOST && stariId.length) {
    // Baza ne dopušta dva retka s istim tjednom: staro mora otići prije upisa.
    provjeri(await obrisi(stariId))
    const ponovni = await upisi(novi)
    const promjena = ponovni.error ? ponovni : await supabase.from('study_plans').update(izmjena).eq('id', plan.id)
    if (promjena.error) {
      if (ponovni.data?.length) await obrisi(ponovni.data.map(w => w.id))
      await supabase.from('plan_weeks').insert(neodradeni)
      throw promjena.error
    }
    return plan.id
  }

  const noviId = (provjeri(upis) ?? []).map(w => w.id)
  const promjena = await supabase.from('study_plans').update(izmjena).eq('id', plan.id)
  if (promjena.error) {
    await obrisi(noviId)
    throw promjena.error
  }
  if (stariId.length) provjeri(await obrisi(stariId))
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
