// Predmeti koje učenik polaže. Popis, grupe, boje i razine dolaze iz zajedničkog
// registra; ovdje je samo ono što treba planu (težina i šifre postojećih planova).
import { DISCERE_SUBJECTS } from '@/lib/discere/subject-registry'

export const KATALOG = DISCERE_SUBJECTS.map(({ id, name, sym, color, group, levels }) => ({
  id, name, sym, color, group, razine: levels.filter((r) => r === 'A' || r === 'B'),
}))
const PO_SIFRI = new Map(KATALOG.map((p) => [p.id, p]))

// Spremljeni planovi razinu ovih predmeta nose u šifri; ostali je nose u polju `razina`.
const SIFRA_S_RAZINOM = { mat: { A: 'mat', B: 'matb' }, eng: { A: 'eng_a', B: 'eng_b' } }
const IZ_SIFRE = Object.fromEntries(
  Object.entries(SIFRA_S_RAZINOM).flatMap(([id, razine]) => Object.entries(razine).map(([razina, sifra]) => [sifra, { id, razina }])),
)

const TEZINA = {
  mat: 1.35, hrv: 1.25, fiz: 1.25, kem: 1.2, matb: 1.15, bio: 1.15, lat: 1.15, grk: 1.15,
  eng_a: 1.1, nje: 1.1, fra: 1.1, tal: 1.1, spn: 1.1, inf: 1.1, pov: 1.1,
  soc: 1, pig: 1, vje: 1, eti: 1,
}

/** Predmet u obliku koji koriste plan i njegova nadzorna ploča. */
export function planPredmet({ id, razina = null }) {
  const predmet = PO_SIFRI.get(id)
  if (!predmet) return null
  const sifra = SIFRA_S_RAZINOM[id]?.[razina] ?? id
  const { razine, ...osnovno } = predmet
  return {
    ...osnovno, id: sifra, predmet: id, razina,
    name: razina ? `${predmet.name} ${razina} (${razina === 'A' ? 'viša' : 'niža'})` : predmet.name,
    tezina: TEZINA[sifra] ?? 1.05,
  }
}

/** Iz šifri ili predmeta spremljenog plana u izbor [{ id, razina }]. */
export function izborIzPlana(predmeti) {
  const izbor = new Map()
  for (const zapis of Array.isArray(predmeti) ? predmeti : []) {
    const sifra = typeof zapis === 'string' ? zapis : zapis?.id
    const { id, razina } = IZ_SIFRE[sifra] ?? { id: sifra, razina: zapis?.razina ?? null }
    if (PO_SIFRI.has(id)) izbor.set(id, { id, razina: PO_SIFRI.get(id).razine.includes(razina) ? razina : null })
  }
  return [...izbor.values()]
}

/**
 * Zapis u checklist_config.subjects: šifre predmeta i, uz predmete s razinom,
 * oznaka „mat:A“. Šifra predmeta uvijek ostaje zasebno, pa je čita i kod koji
 * razine ne poznaje.
 */
export function uZapis(izbor) {
  return izbor.flatMap(({ id, razina }) => (razina ? [id, `${id}:${razina}`] : [id]))
}

export function izZapisa(zapis) {
  const oznake = (Array.isArray(zapis) ? zapis : []).filter((o) => typeof o === 'string')
  return oznake.filter((o) => PO_SIFRI.has(o)).map((id) => ({
    id, razina: PO_SIFRI.get(id).razine.find((r) => oznake.includes(`${id}:${r}`)) ?? null,
  }))
}

/** Sam „hrv“ je zadana vrijednost baze, a ne učenikov izbor. */
export const jeIzabrano = (izbor) => izbor.some(({ id }) => id !== 'hrv')

/** Predmeti kojima učenik još nije odabrao razinu. */
export const bezRazine = (izbor) => izbor
  .filter(({ id, razina }) => !razina && PO_SIFRI.get(id)?.razine.length)
  .map(({ id }) => PO_SIFRI.get(id).name)

/** Tjedni plana samo za predmete iz plana; odrađeni tjedni maknutih predmeta ostaju u bazi. */
export function tjedniPredmeta(weeks, predmeti) {
  const izbor = izborIzPlana(predmeti)
  if (!izbor.length) return weeks
  const sifre = new Set(izbor.map(({ id }) => id))
  const nazivi = izbor.map(({ id }) => PO_SIFRI.get(id).name)
  return weeks.filter((w) => {
    const id = IZ_SIFRE[w.subject_id]?.id ?? w.subject_id
    if (PO_SIFRI.has(id)) return sifre.has(id)
    // Stariji PRO tjedni umjesto šifre nose naziv, npr. „Fizika + korekcija“.
    const naziv = String(w.subject_name ?? '')
    return naziv === 'Svi predmeti' || nazivi.some((n) => naziv.startsWith(n))
  })
}

/** Svi predmeti u obliku plana, po jedan za svaku razinu matematike i engleskoga. */
export const PREDMETI_PLAN = KATALOG.flatMap(({ id }) => (
  SIFRA_S_RAZINOM[id] ? ['A', 'B'].map((razina) => planPredmet({ id, razina })) : [planPredmet({ id })]
))

/** Razdvaja teme istog tjedna i teme dodatnog predmeta u plan_weeks.topic. */
export const RAZMAK = ' · '
export const RAZMAK_DODATNOG = ' / '

/**
 * Teme koje je učenik stvarno odradio, po predmetu. Ponavljanja, analize i
 * simulacije ne broje se kao naučena tema, a ista tema drugog predmeta ostaje.
 * @returns {{predmet: string, tema: string}[]}
 */
export function odradeneTeme(weeks) {
  return (weeks ?? []).flatMap(({ subject_id, topic }) => {
    const glavni = IZ_SIFRE[subject_id]?.id ?? subject_id
    return String(topic ?? '').split(RAZMAK).flatMap((dio) => {
      const dodatni = dio.startsWith('Uz to ') && KATALOG.find((p) => dio.startsWith(`Uz to ${p.name}`))
      if (dodatni) return dio.slice(dio.indexOf(': ') + 2).split(RAZMAK_DODATNOG).map((tema) => ({ predmet: dodatni.id, tema }))
      return [{ predmet: glavni, tema: dio.replace(/ — prioritetni fokus$/, '') }]
    })
  })
}
