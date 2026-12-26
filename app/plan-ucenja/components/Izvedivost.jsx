'use client'
import { SATI_PO_TEMI } from '../lib/raspored'

/** Kaže stane li gradivo u zadane sate prije ispita i što učiniti ako ne stane. */
export default function Izvedivost({ rezultat, satiTjedno }) {
  const { stane, ukupno, rasporedeno, visak, potrebnoSati } = rezultat
  return (
    <div role="status" style={{
      marginTop: 16, padding: '14px 16px', borderRadius: 16, fontSize: 14, lineHeight: 1.55, color: 'var(--text)',
      background: stane ? 'rgba(62,207,110,.07)' : 'rgba(233,180,70,.08)',
      border: `1px solid ${stane ? 'rgba(62,207,110,.25)' : 'rgba(233,180,70,.35)'}`,
    }}>
      <strong style={{ display: 'block', marginBottom: 4 }}>
        {stane ? 'Gradivo stane prije ispita.' : 'Gradivo ne stane prije ispita.'}
      </strong>
      {stane
        ? `Uz ${satiTjedno} h tjedno raspoređene su sve teme (${ukupno}).`
        : `Broj tema koje stanu uz ${satiTjedno} h tjedno: ${rasporedeno} od ${ukupno}. Ostaje: ${visak.map((p) => `${p.name} (${p.tema})`).join(', ')}.`}
      {!stane && (
        <span style={{ display: 'block', marginTop: 6 }}>
          {potrebnoSati
            ? `Sve bi stalo uz najmanje ${potrebnoSati} h tjedno ili uz manje predmeta.`
            : 'Ne bi stalo ni uz 20 h tjedno. Kreni od obveznih predmeta i onih koji ti trebaju za upis.'}
        </span>
      )}
      <span style={{ display: 'block', marginTop: 6, fontSize: 12, color: 'var(--muted)' }}>
        Računamo {SATI_PO_TEMI} h po temi, a dio tjedana ostaje za ponavljanje i provjeru.
      </span>
    </div>
  )
}
