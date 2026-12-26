// Raspodjela tema po tjednima unutar sati koje je učenik zadao.
// Čista funkcija: iste ulazne vrijednosti uvijek daju isti raspored.

/** Početna pretpostavka: toliko sati traži jedna tema. Učenik je može promijeniti. */
export const SATI_PO_TEMI = 3
export const IZBOR_SATI_PO_TEMI = [2, 3, 4]

export const temaTjedno = (sati, poTemi = SATI_PO_TEMI) => Math.max(1, Math.floor(sati / poTemi))

// U tjednu ispita ne uvodi se novo gradivo, osim ako je ispit već ovaj tjedan.
const zadnjiTjedanUcenja = (p) => Math.max(1, p.kraj - 1)

function slozi(predmeti, tjedana, poTjednu, jePoseban, biraj) {
  const stanje = predmeti.map((p, red) => ({ ...p, red, uzeto: 0 }))
  const raspored = []
  let prosli = null
  for (let tjedan = 1; tjedan <= tjedana; tjedan++) {
    const dijelovi = []
    let mjesta = jePoseban(tjedan) ? 0 : poTjednu
    while (mjesta > 0) {
      const moguci = stanje.filter((p) => p.uzeto < p.teme.length && zadnjiTjedanUcenja(p) >= tjedan)
      if (!moguci.length) break
      const p = biraj(moguci, tjedan, prosli)
      const teme = p.teme.slice(p.uzeto, p.uzeto + mjesta)
      p.uzeto += teme.length
      mjesta -= teme.length
      dijelovi.push({ predmet: predmeti[p.red], teme })
    }
    if (dijelovi.length) prosli = dijelovi[0].predmet.id
    raspored.push(dijelovi)
  }
  const nestalo = stanje.map((p) => ({ id: p.id, name: p.name, tema: p.teme.length - p.uzeto })).filter((p) => p.tema > 0)
  return { raspored, nestalo }
}

const najveci = (lista, ocjena) => lista.reduce((a, b) => (ocjena(b) > ocjena(a) ? b : a))

// Svaki predmet počne rano, zatim prednost ima onaj kojemu do ispita ostaje najviše tema po tjednu.
function uravnotezeno(moguci, tjedan, prosli) {
  const novi = moguci.filter((p) => p.uzeto === 0)
  if (novi.length) return najveci(novi, (p) => -zadnjiTjedanUcenja(p) - p.red / 1000)
  const ostali = moguci.length > 1 ? moguci.filter((p) => p.id !== prosli) : moguci
  return najveci(ostali, (p) => ((p.teme.length - p.uzeto) / (zadnjiTjedanUcenja(p) - tjedan + 1)) * p.tezina)
}

// Najraniji ispit prvi: ako ovako ne stane, ne stane nikako.
const poRoku = (moguci) => najveci(moguci, (p) => -zadnjiTjedanUcenja(p) - p.red / 1000)

/**
 * @param {{id: string, name: string, tezina: number, teme: string[], kraj: number}[]} predmeti
 *   `kraj` je tjedan ispita
 * @returns {{raspored: {predmet: object, teme: string[]}[][], nestalo: {id: string, name: string, tema: number}[]}}
 */
export function rasporedi(predmeti, tjedana, sati, jePoseban = () => false, satiPoTemi = SATI_PO_TEMI) {
  const poTjednu = temaTjedno(sati, satiPoTemi)
  const prvi = slozi(predmeti, tjedana, poTjednu, jePoseban, uravnotezeno)
  if (!prvi.nestalo.length) return prvi
  const drugi = slozi(predmeti, tjedana, poTjednu, jePoseban, poRoku)
  return drugi.nestalo.length ? prvi : drugi
}
