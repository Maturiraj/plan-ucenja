// Trajanje plana prema službenim datumima ispita odabranih predmeta.
import { getNextMaturaDate } from '@/lib/dashboard/helpers'

const TJEDAN_MS = 7 * 24 * 60 * 60 * 1000

const sifre = (predmeti) => (predmeti || []).map((p) => p.id).filter(Boolean)

/** Prvi ispit među odabranim predmetima. */
export function prviIspit(predmeti, sada = new Date()) {
  return getNextMaturaDate(sada, sifre(predmeti))
}

/** Redni broj tjedna plana u kojem se predmet piše: { [id]: tjedan }. */
export function tjedniIspita(predmeti, sada = new Date()) {
  return Object.fromEntries(sifre(predmeti).map((id) => {
    const dana = getNextMaturaDate(sada, [id]) - sada
    return [id, Math.max(1, Math.ceil(dana / TJEDAN_MS))]
  }))
}

/**
 * Predmeti koje u ovom roku još treba učiti. Kad je ispit prošao, sljedeći datum
 * je tek iduće godine, pa bi predmet razvukao plan na cijelu godinu.
 */
export function predstojeci(predmeti, sada = new Date()) {
  const granica = prviIspit(predmeti, sada).getTime() + 120 * 24 * 60 * 60 * 1000
  return predmeti.filter((p) => getNextMaturaDate(sada, [p.id]).getTime() <= granica)
}

/** Broj tjedana do zadnjeg ispita, da plan pokrije cijelo razdoblje. */
export function trajanjePlana(predmeti, sada = new Date()) {
  return Math.max(1, ...Object.values(tjedniIspita(predmeti, sada)))
}

/** Lokalni datum kao 'YYYY-MM-DD' (toISOString bi ponoć vratio na dan prije). */
export function isoDatum(date) {
  const dva = (n) => String(n).padStart(2, '0')
  return `${date.getFullYear()}-${dva(date.getMonth() + 1)}-${dva(date.getDate())}`
}

/** 1 tjedan, 3 tjedna, 5 tjedana, 23 tjedna. */
export function rijecTjedan(n) {
  const zadnja = n % 10
  if (n % 100 >= 11 && n % 100 <= 14) return 'tjedana'
  return zadnja === 1 ? 'tjedan' : zadnja >= 2 && zadnja <= 4 ? 'tjedna' : 'tjedana'
}
