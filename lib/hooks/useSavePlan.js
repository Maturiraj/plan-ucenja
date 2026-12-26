// lib/hooks/useSavePlan.js
'use client'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { buildFreePlan, buildProPlan } from '@/app/plan-ucenja/lib/planGenerator'
import { pocetakTjedna, tjedanPlana } from '@/app/plan-ucenja/lib/kalendar'
import { isoDatum, predstojeci, prviIspit, tjedniIspita, trajanjePlana } from '@/app/plan-ucenja/lib/rokovi'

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
async function izmijeniPlan(supabase, plan, { userId, selectedSubjects, satiTjedno, planType, build }) {
  const stari = provjeri(await supabase.from('plan_weeks').select('*').eq('plan_id', plan.id)) ?? []
  const odradeni = stari.filter(w => w.completed)
  const neodradeni = stari.filter(w => !w.completed)

  const tekuci = tjedanPlana(plan.created_at, isoDatum(new Date()))
  const pomak = Math.max(tekuci, ...odradeni.map(w => w.week_num + 1)) - 1
  const od = pocetakTjedna(plan.created_at, pomak + 1)
  const zaUcenje = predstojeci(selectedSubjects)
  const novi = build(
    zaUcenje, satiTjedno, trajanjePlana(zaUcenje, od), tjedniIspita(zaUcenje, od),
    odradeni.map(w => w.topic ?? ''),
  ).map(w => redakTjedna(w, plan.id, userId, pomak))

  if (neodradeni.length) provjeri(await supabase.from('plan_weeks').delete().eq('plan_id', plan.id).eq('completed', false))
  try {
    provjeri(await supabase.from('plan_weeks').insert(novi))
    provjeri(await supabase.from('study_plans').update({
      subjects:       selectedSubjects,
      hours_per_week: satiTjedno,
      plan_type:      planType,
      matura_date:    isoDatum(prviIspit(selectedSubjects)),
    }).eq('id', plan.id))
  } catch (e) {
    // Vrati raspored kakav je bio, da učenik ne ostane s pola plana.
    await supabase.from('plan_weeks').delete().eq('plan_id', plan.id).eq('completed', false)
    if (neodradeni.length) await supabase.from('plan_weeks').insert(neodradeni)
    throw e
  }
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
   * @param {number}   opts.tjednaDoMature    - trajanje plana, do zadnjeg ispita odabranih predmeta
   * @param {'free'|'pro'} opts.planType
   * @returns {Promise<{planId: string|null, error: string|null}>}
   */
  const savePlan = async ({ userId, selectedSubjects, satiTjedno, tjednaDoMature, planType = 'free' }) => {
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
        planId = await izmijeniPlan(supabase, aktivni, { userId, selectedSubjects, satiTjedno, planType, build })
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
        const weeks = build(zaUcenje, satiTjedno, tjednaDoMature, tjedniIspita(zaUcenje))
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
