// Učenikov izbor predmeta: isti zapis čitaju plan, /dashboard i checklist.
// Prijavljeni ga imaju u checklist_config, a neprijavljeni u ovom pregledniku.
import { createClient } from '@/lib/supabase/client'
import { izborIzPlana, izZapisa, odradeneTeme, jeIzabrano, uZapis } from './predmeti'

const LS_IZBOR = 'maturiraj_subjects_v1'

function lokalniIzbor() {
  try { return izZapisa(JSON.parse(localStorage.getItem(LS_IZBOR))) } catch { return [] }
}

/** @returns {Promise<{izbor: {id: string, razina: string|null}[], plan: object|null, odradeno: {predmet: string, tema: string}[]}>} */
export async function ucitajIzbor(userId) {
  let plan = null
  let odradeno = []
  if (userId) {
    try {
      const db = createClient()
      const [planRes, configRes] = await Promise.all([
        db.from('study_plans').select('id, subjects, hours_per_week').eq('user_id', userId).eq('is_active', true)
          .order('created_at', { ascending: false }).limit(1).maybeSingle(),
        db.from('checklist_config').select('subjects').eq('user_id', userId).maybeSingle(),
      ])
      plan = planRes.data ?? null
      if (plan) {
        const { data } = await db.from('plan_weeks').select('subject_id, topic').eq('plan_id', plan.id).eq('completed', true)
        odradeno = odradeneTeme(data)
      }
      const izPlana = izborIzPlana(plan?.subjects)
      if (izPlana.length) return { izbor: izPlana, plan, odradeno }
      const izbor = izZapisa(configRes.data?.subjects)
      if (jeIzabrano(izbor)) return { izbor, plan, odradeno }
    } catch { /* bez veze ostaje lokalni izbor */ }
  }
  return { izbor: lokalniIzbor(), plan, odradeno }
}

/** Sprema izbor; greška ne prekida izradu plana. */
export async function spremiIzbor(userId, izbor) {
  const subjects = uZapis(izbor)
  try { localStorage.setItem(LS_IZBOR, JSON.stringify(subjects)) } catch { /* pohrana nedostupna */ }
  if (!userId) return
  try {
    await createClient().from('checklist_config')
      .upsert({ user_id: userId, subjects, updated_at: new Date().toISOString() }, { onConflict: 'user_id' })
  } catch { /* lokalni zapis ostaje */ }
}
