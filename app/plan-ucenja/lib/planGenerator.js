// app/plan-ucenja/lib/planGenerator.js
// Gradivo po predmetu i izrada tjednog plana
import { RAZMAK, RAZMAK_DODATNOG } from './predmeti'
import { rasporedi } from './raspored'

/* ─── Tjedni sadržaj — izveden iz SKRIPTE ─────── */
// Svaka tema je oblikovana kao "Poglavlje — Tema" za jasnoću u planu
export const TJEDNI_SADRZAJ = {

  hrv: [
    'Književnost — Moderna: Matoš, Kranjčević, Nazor',
    'Književnost — Avangarda: Krleža, Ujević, Šimić',
    'Suvremena hr. proza: Marinković, Parun, Slamnig',
    'Svjetska književnost: Realizam i Modernizam',
    'Svjetska književnost: Egzistencijalizam',
    'Jezikoslovlje — Fonetika i morfologija',
    'Jezikoslovlje — Sintaksa i leksikologija',
    'Pisanje eseja: Analiza teksta i argumentacija',
    'Ponavljanje književnosti + simulacija eseja',
  ],

  mat: [
    'Skupovi i logika — skupovi, veznici, kvantifikatori',
    'Realni brojevi — apsolutna vrijednost, intervali, nejednakosti',
    'Funkcije — definicija, kompozicija, inverzna funkcija',
    'Trigonometrija — funkcije, adicijske formule, jednadžbe',
    'Derivacije — pravila deriviranja, složene funkcije',
    'Primjena derivacija — monotnost, ekstremi, asimptote',
    'Integrali — neodređeni integral, metode integracije',
    'Određeni integral i primjena (površine, volumeni)',
    'Kompleksni brojevi — algebarski i trigonometrijski oblik',
    'Nizovi i redovi — aritmetički, geometrijski, limesi',
    'Kombinatorika i vjerojatnost',
    'Ponavljanje i simulacija ispita',
  ],

  matb: [
    'Realni brojevi i skupovi — operacije, intervali',
    'Algebarski izrazi — polinomi, rastav, jednadžbe',
    'Funkcije i grafovi — linearna, kvadratna',
    'Eksponencijalna i logaritamska funkcija',
    'Trigonometrija — kutovi, funkcije, pravokutni trokut',
    'Geometrija — trokuti i četverokuti',
    'Geometrija — kružnica i tijela',
    'Statistika — deskriptivna statistika i vjerojatnost',
    'Kombinatorika',
    'Ponavljanje i simulacija ispita',
  ],

  eng_a: [
    'Grammar — Complex tenses, Conditionals & Inversion',
    'Grammar — Passive Voice, Reported Speech, Subjunctive',
    'Vocabulary — Academic English (AWL) & Collocations',
    'Vocabulary — Phrasal verbs & Idiomatic expressions',
    'Writing — Argumentative essay (viša razina)',
    'Writing — Formal letter, Report & Review',
    'Reading & Listening — Inference, Note-taking & Gapped text',
    'Exam strategies + simulacija ispita (A razina)',
  ],

  eng_b: [
    'Grammar — Tenses (Present, Past, Future) & Conditionals',
    'Grammar — Passive Voice & Reported Speech',
    'Vocabulary — Everyday & thematic vocabulary',
    'Vocabulary — Phrasal verbs & Common collocations',
    'Writing — Informal letter, Email & Short story',
    'Reading & Listening — Main idea & Detail tasks',
    'Ponavljanje + simulacija ispita (B razina)',
  ],

  eng: [
    'Grammar — Complex tenses & Conditionals',
    'Grammar — Passive Voice, Reported Speech, Inversion',
    'Vocabulary — Academic English (AWL)',
    'Vocabulary — Phrasal verbs & Collocations',
    'Writing — Argumentative essay',
    'Writing — Formal letter & Report',
    'Reading & Listening — Inference & Note-taking',
    'Exam strategies + simulacija ispita',
  ],

  nje: [
    'Gramatika — Konjunktiv I i II',
    'Gramatika — Pasiv i infinitivne konstrukcije',
    'Vokabular — akademski i feste Wendungen',
    'Pisanje — Erörterung i Formeller Brief',
    'Čitanje i slušanje — strategije razumijevanja',
    'Ponavljanje + simulacija ispita',
  ],

  fra: [
    'Grammaire — Subjonctif i Conditionnel',
    'Grammaire — Participe i Gérondif',
    'Expression écrite — Dissertation',
    'Expression écrite — Lettre formelle i Résumé',
    'Compréhension — strategije čitanja i slušanja',
    'Ponavljanje + simulacija ispita',
  ],

  tal: [
    'Grammatica — Congiuntivo i Condizionale',
    'Grammatica — Participio i Gerundio',
    'Scrittura — Saggio i Lettera formale',
    'Comprensione — strategije čitanja i slušanja',
    'Ponavljanje + simulacija ispita',
  ],

  spn: [
    'Gramática — Subjuntivo i Condicional',
    'Gramática — Pasiva i Estilo indirecto',
    'Escritura — Ensayo argumentativo',
    'Escritura — Carta formal i Resumen',
    'Comprensión — strategije čitanja i slušanja',
    'Ponavljanje + simulacija ispita',
  ],

  fiz: [
    'Mehanika — Kinematika i Newtonovi zakoni',
    'Mehanika — Rad, energija i zakoni očuvanja',
    'Termodinamika — Toplina, idealni plin, zakoni',
    'Valovi i optika — mehanički valovi i zvuk',
    'Elektromagnetski valovi i optika',
    'Elektromagnetizam — Elektrostatika i struja',
    'Elektromagnetizam — Magnetsko polje',
    'Moderna fizika — Fotoefekt, atomi, nuklearna',
    'Ponavljanje + simulacija ispita',
  ],

  kem: [
    'Građa tvari — Atomska struktura i periodni sustav',
    'Kemijska veza — ionska, kovalentna, VSEPR',
    'Stehiometrija — mol, reakcije, otopine',
    'Oksido-redukcija i redoks reakcije',
    'Anorganska kemija — kiseline, baze, soli',
    'Organska kemija — ugljikovodici',
    'Organska kemija — funkcionalne skupine i biomolekule',
    'Fizikalna kemija — ravnoteža i kinetika',
    'Elektrokemija',
    'Ponavljanje + simulacija ispita',
  ],

  bio: [
    'Stanična biologija — prokarioti, eukarioti, organeli',
    'Stanični ciklus — dioba i rast',
    'Genetika — Mendelovi zakoni i DNK replikacija',
    'Genetika — transkripcija, translacija, mutacije',
    'Evolucija — Darwinova teorija i mehanizmi',
    'Evolucija — Specijacija i bioraznolikost',
    'Ekologija — ekosustavi i biogeokemijski ciklusi',
    'Anatomija čovjeka — krvožilni i dišni sustav',
    'Anatomija čovjeka — živčani i imunološki sustav',
    'Ponavljanje + simulacija ispita',
  ],

  inf: [
    'Algoritmi — pseudokod, dijagrami toka, složenost',
    'Python — varijable, tipovi, uvjeti i petlje',
    'Python — funkcije, liste i rječnici',
    'Baze podataka — relacijski model i SQL osnove',
    'Baze podataka — normalizacija i upiti',
    'Računalne mreže — protokoli i TCP/IP',
    'Sigurnost na internetu i zaštita podataka',
    'Digitalni sustavi — brojevni sustavi i logička vrata',
    'Ponavljanje + simulacija ispita',
  ],

  geo: [
    'Fizička geografija — kartografija i litosfera',
    'Fizička geografija — atmosfera, klima i hidrosfera',
    'Demografija — demografski procesi i migracije',
    'Naselja i urbanizacija',
    'Gospodarska geografija — poljoprivreda i industrija',
    'Gospodarska geografija — promet i turizam',
    'Hrvatska — geografski pregled',
    'Europa i kontinenti — regionalna geografija',
    'Ponavljanje + simulacija ispita',
  ],

  pov: [
    'Novi vijek — Humanizam, renesansa, otkrića',
    'Novi vijek — Reformacija i apsolutizam',
    'Dugotrajno 19. st. — Francuska revolucija i Bečki kongres',
    'Dugotrajno 19. st. — Nacionalizam i industrijalizacija',
    'Kratko 20. st. — I. svjetski rat i međuratje',
    'Kratko 20. st. — II. svjetski rat',
    'Hladni rat i suvremeni svijet',
    'Hrvatska povijest — Habsburška monarhija i preporod',
    'Hrvatska povijest — Domovinski rat i neovisnost',
    'Ponavljanje + simulacija ispita',
  ],

  psi: [
    'Uvod u psihologiju — predmet, metode, grane',
    'Biološke osnove ponašanja — živčani sustav i mozak',
    'Kognitivni procesi — percepcija i pamćenje',
    'Kognitivni procesi — mišljenje, jezik i inteligencija',
    'Motivacija i emocije — teorije i stres',
    'Socijalna psihologija — stavovi i konformizam',
    'Socijalna psihologija — predrasude i grupna dinamika',
    'Ponavljanje + simulacija ispita',
  ],

  soc: [
    'Uvod u sociologiju — predmet, metode, teorije',
    'Socijalizacija i kultura',
    'Društvena struktura — slojevi, mobilnost, nejednakost',
    'Institucije — obitelj i obrazovanje',
    'Institucije — religija i politika',
    'Socijalne promjene — globalizacija i modernizacija',
    'Urbano i ruralno — suvremene promjene',
    'Ponavljanje + simulacija ispita',
  ],

  fil: [
    'Uvod u filozofiju — antička filozofija, Sokrat, Platon',
    'Antička filozofija — Aristotel i helenizam',
    'Spoznajna teorija — racionalizam vs empirizam',
    'Spoznajna teorija — Kant i suvremena epistemologija',
    'Etika — metaetika i normativna etika',
    'Etika — primijenjena etika',
    'Filozofija uma — tijelo, um, slobodna volja',
    'Ponavljanje + simulacija ispita',
  ],

  log: [
    'Klasična logika — izjave, veznici, istinitosne tablice',
    'Klasična logika — tautologije i kontradikcije',
    'Argumentacija — deduktivni argumenti i indukcija',
    'Pogreške u zaključivanju i sofizmi',
    'Simbolička logika — predikatna logika',
    'Simbolička logika — kvantifikatori i formalizacija',
    'Ponavljanje + simulacija ispita',
  ],

  pig: [
    'Politički sustavi — demokracija i parlamentarizam',
    'Politički sustavi — predsjednički sustav i autoritarizam',
    'Institucije RH — Sabor, Vlada, Predsjednik',
    'EU institucije i lokalna samouprava',
    'Osnove ekonomije — tržišni mehanizmi i inflacija',
    'Osnove ekonomije — BDP i fiskalna politika',
    'Međunarodni odnosi — UN, NATO i geopolitika',
    'Globalizacija i suvremeni izazovi',
    'Ponavljanje + simulacija ispita',
  ],

  vje: [
    'Biblija — Stari zavjet: pregled i ključni tekstovi',
    'Biblija — Novi zavjet i kristologija',
    'Ekleziologija — nauk o Crkvi',
    'Crkvena povijest — rani kršćani i raskolni',
    'Crkvena povijest — reformacija i Crkva danas',
    'Etika — temeljne vrijednosti i dostojanstvo osobe',
    'Bioetika i socijalni nauk Crkve',
    'Ponavljanje + simulacija ispita',
  ],

  eti: [
    'Temelji etike — što je etika, norme, savjest',
    'Etički sustavi — virtue ethics i deontologija',
    'Etički sustavi — utilitarizam i diskursna etika',
    'Primijenjena etika — bioetika',
    'Primijenjena etika — ekološka i medijska etika',
    'Poslovna etika i profesionalna odgovornost',
    'Ponavljanje + simulacija ispita',
  ],

  gla: [
    'Glazbena teorija — note, ritam, ljestvice, tonalitet',
    'Glazbena teorija — harmonija i kontrapunkt',
    'Glazbena povijest — Barok i Klasicizam',
    'Glazbena povijest — Romantizam i 20. stoljeće',
    'Oblici i žanrovi — sonata i simfonija',
    'Oblici i žanrovi — opera, jazz i pop',
    'Analiza glazbenog djela + slušanje',
    'Ponavljanje + simulacija ispita',
  ],

  lik: [
    'Likovna teorija — likovni elementi i kompozicija',
    'Likovna teorija — boja, kontrast i prostor',
    'Povijest umjetnosti — antika i srednji vijek',
    'Povijest umjetnosti — renesansa i barok',
    'Povijest umjetnosti — modernizam',
    'Suvremena umjetnost i mediji',
    'Hrvatska likovna baština — romanika do danas',
    'Analiza likovnog djela + ponavljanje',
  ],

  lat: [
    'Gramatika — I. i II. deklinacija',
    'Gramatika — III., IV. i V. deklinacija',
    'Gramatika — konjugacije i glagolska vremena',
    'Gramatika — sintaksa i particip',
    'Gramatika — infinitiv i neizravni govor',
    'Tekstovi — Ciceron: odabrani odlomci',
    'Tekstovi — Vergilije i Cezar',
    'Rimska kultura i povijest + prijevod',
    'Ponavljanje + simulacija ispita',
  ],

  grk: [
    'Grčka pisma, fonologija i izgovor',
    'Gramatika — I. i II. deklinacija',
    'Gramatika — III. deklinacija',
    'Gramatika — konjugacije i prezent',
    'Gramatika — aorist i ostala vremena',
    'Gramatika — particip i neizravni govor',
    'Tekstovi — Homer: odabrani odlomci',
    'Tekstovi — Platon i Herodot',
    'Grčka filozofija i kultura + prijevod',
    'Ponavljanje + simulacija ispita',
  ],
}

/* ─── Generatori plana ─────────────────────────── */

/** Teme predmeta; razine bez vlastitog popisa dijele popis predmeta. */
export function temePredmeta(predmet) {
  return TJEDNI_SADRZAJ[predmet.id] || TJEDNI_SADRZAJ[predmet.predmet] || ['Osnove', 'Napredne teme', 'Ponavljanje i vježba']
}

// Svaki četvrti tjedan je ponavljanje, pa u njemu nema novih tema.
const jePonavljanje = (tjedan) => tjedan % 4 === 0
const jeProPosebno = (tjedan) => tjedan % 4 === 0 || tjedan % 6 === 0

function pripremi(predmeti, tjedana, ispiti, odradeno) {
  return predmeti.map((p) => ({
    ...p,
    tezina: p.tezina || 1,
    teme: temePredmeta(p).filter((tema) => !odradeno.some((o) => o.predmet === (p.predmet ?? p.id) && o.tema === tema)),
    kraj: ispiti?.[p.id] ?? tjedana + 1,
  }))
}

function preostali(predmeti, tjedan) {
  const rezultat = predmeti.filter((p) => p.kraj >= tjedan)
  return rezultat.length ? rezultat : predmeti
}

// Kad su sve teme raspoređene, tjedan ide na ponavljanje predmeta kojemu ispit još nije prošao.
function obnova(predmeti, tjedan, poTjednu) {
  const uIgri = preostali(predmeti, tjedan)
  const predmet = uIgri[tjedan % uIgri.length]
  const teme = temePredmeta(predmet)
  const od = Math.floor(tjedan / uIgri.length) % teme.length
  return { predmet, teme: Array.from({ length: Math.min(poTjednu, teme.length) }, (_, i) => teme[(od + i) % teme.length]) }
}

function opisTjedna(dijelovi) {
  const [glavni, ...ostali] = dijelovi
  return [...glavni.teme, ...ostali.map((d) => `Uz to ${d.predmet.name}: ${d.teme.join(RAZMAK_DODATNOG)}`)].join(RAZMAK)
}

/**
 * Stane li gradivo svih predmeta u zadane sate prije ispita?
 * `potrebnoSati` je najmanji tjedni broj sati (do 20) uz koji stane, ili null.
 */
export function izvedivost(selectedSubjects, satiTjedno, weeks, ispiti = null, odradeno = [], pro = false, satiPoTemi = undefined) {
  const predmeti = pripremi(selectedSubjects, weeks, ispiti, odradeno)
  const poseban = pro ? jeProPosebno : jePonavljanje
  const nestalo = (sati) => rasporedi(predmeti, weeks, sati, poseban, satiPoTemi).nestalo
  const visak = nestalo(satiTjedno)
  let potrebnoSati = null
  if (visak.length) for (let sati = satiTjedno + 1; sati <= 20 && !potrebnoSati; sati++) if (!nestalo(sati).length) potrebnoSati = sati
  const ukupno = predmeti.reduce((zbroj, p) => zbroj + p.teme.length, 0)
  return { stane: !visak.length, ukupno, rasporedeno: ukupno - visak.reduce((z, p) => z + p.tema, 0), visak, potrebnoSati }
}

export function buildFreePlan(selectedSubjects, satiTjedno, weeks, ispiti = null, odradeno = [], satiPoTemi = undefined) {
  if (!selectedSubjects.length) return []
  const predmeti = pripremi(selectedSubjects, weeks, ispiti, odradeno)
  const { raspored } = rasporedi(predmeti, weeks, satiTjedno, jePonavljanje, satiPoTemi)

  return raspored.map((dijelovi, index) => {
    const tjedan = index + 1
    if (jePonavljanje(tjedan)) {
      const examWeek = tjedan % 8 === 0
      return {
        tjedan, predmetId: 'Svi predmeti', predmet: 'Svi predmeti', sym: '🔁', color: '#e9b446',
        tema: examWeek ? 'Simulacija ispita + analiza pogrešaka' : 'Ponavljanje prethodnih cjelina i kratka samoprovjera',
        sati: satiTjedno,
        note: examWeek
          ? 'Riješi zadatke pod vremenom i zapiši 3 najveće slabe točke.'
          : 'Lagano konsolidiraj gradivo prije prelaska na nove teme.',
      }
    }
    const obnavlja = !dijelovi.length
    const sadrzaj = obnavlja ? [obnova(predmeti, tjedan, 2)] : dijelovi
    const { predmet } = sadrzaj[0]
    return {
      tjedan, predmetId: predmet.id, predmet: predmet.name, sym: predmet.sym, color: predmet.color,
      tema: obnavlja ? `Obnova: ${opisTjedna(sadrzaj)}` : opisTjedna(sadrzaj),
      sati: satiTjedno,
      note: obnavlja
        ? 'Sve teme su raspoređene. Ponovi gradivo i riješi zadatke bez pomoći.'
        : 'Fokus na razumijevanje gradiva, zatim kratko aktivno ponavljanje.',
    }
  })
}

export function buildProPlan(selectedSubjects, satiTjedno, weeks, ispiti = null, odradeno = [], satiPoTemi = undefined) {
  if (!selectedSubjects.length) return []
  const predmeti = pripremi(selectedSubjects, weeks, ispiti, odradeno)
  const poTezini = [...predmeti].sort((a, b) => b.tezina - a.tezina)
  const { raspored } = rasporedi(predmeti, weeks, satiTjedno, jeProPosebno, satiPoTemi)

  return raspored.map((dijelovi, index) => {
    const tjedan = index + 1
    const isExamWeek = tjedan % 6 === 0
    const [najtezi, drugi = najtezi] = preostali(poTezini, tjedan)

    if (jeProPosebno(tjedan)) {
      const predmet = isExamWeek ? najtezi : drugi
      const teme = temePredmeta(predmet)
      const tema = teme[index % teme.length]
      return {
        tjedan, predmetId: predmet.id, sym: predmet.sym, color: predmet.color, sati: satiTjedno,
        predmet: isExamWeek ? predmet.name : `${predmet.name} + korekcija`,
        tema: isExamWeek ? `Mini simulacija ispita i provjera: ${tema}` : `Analiza slabih točaka: ${tema}`,
        note: isExamWeek
          ? `Rana provjera za ${predmet.name}: riješi ispit pod vremenom i zapiši pogreške.`
          : 'Vrati se na teme koje su ti išle slabije prije nego kreneš dalje.',
      }
    }
    const obnavlja = !dijelovi.length
    const sadrzaj = obnavlja ? [obnova(predmeti, tjedan, 2)] : dijelovi
    const { predmet } = sadrzaj[0]
    return {
      tjedan, predmetId: predmet.id, predmet: predmet.name, sym: predmet.sym, color: predmet.color, sati: satiTjedno,
      tema: obnavlja ? `Obnova: ${opisTjedna(sadrzaj)}` : opisTjedna(sadrzaj),
      note: obnavlja
        ? 'Sve teme su raspoređene. Ponovi gradivo i riješi zadatke bez pomoći.'
        : 'Prednost ima predmet kojemu do ispita ostaje najviše gradiva.',
    }
  })
}
