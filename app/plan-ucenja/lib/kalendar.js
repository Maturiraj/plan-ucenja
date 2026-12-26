// Dani i tjedni plana. Tjedan 1 počinje danom kad je plan spremljen.
import { isoDatum } from './rokovi'

const DAN_MS = 86400000
const dodaj = (iso, dana) => new Date(Date.parse(iso) + dana * DAN_MS).toISOString().slice(0, 10)

/** Redni broj tjedna plana za zadani dan ('YYYY-MM-DD'). */
export function tjedanPlana(pocetak, dan) {
  const razlika = Math.round((Date.parse(dan) - Date.parse(isoDatum(new Date(pocetak)))) / DAN_MS)
  return Math.max(1, Math.floor(razlika / 7) + 1)
}

/**
 * Redovi kalendara: svaki red je jedan tjedan plana sa sedam dana, a prvi sadrži današnji dan.
 * @returns {{broj: number, tjedan: object|null, dani: string[]}[]}
 */
export function kalendarPlana(plan, weeks, sada = new Date(), redova = 4) {
  if (!plan?.created_at) return []
  const pocetak = isoDatum(new Date(plan.created_at))
  const prvi = tjedanPlana(plan.created_at, isoDatum(sada))
  return Array.from({ length: redova }, (_, i) => {
    const broj = prvi + i
    return {
      broj,
      tjedan: weeks.find((w) => w.week_num === broj) ?? null,
      dani: Array.from({ length: 7 }, (_, d) => dodaj(pocetak, (broj - 1) * 7 + d)),
    }
  })
}

/** Lokalna ponoć prvog dana zadanog tjedna plana. */
export function pocetakTjedna(pocetak, broj) {
  const [godina, mjesec, dan] = dodaj(isoDatum(new Date(pocetak)), (broj - 1) * 7).split('-').map(Number)
  return new Date(godina, mjesec - 1, dan)
}
