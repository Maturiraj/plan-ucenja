'use client'
import { IZBOR_SATI_PO_TEMI } from '../lib/raspored'

/** Kaže stane li gradivo u zadane sate prije ispita i što učiniti ako ne stane. */
export default function Izvedivost({ rezultat, satiTjedno, satiPoTemi, onSatiPoTemi }) {
  const { stane, ukupno, rasporedeno, visak, potrebnoSati } = rezultat
  return (
    <div style={{
      marginTop: 16, padding: '14px 16px', borderRadius: 16, fontSize: 14, lineHeight: 1.55, color: 'var(--text)',
      background: stane ? 'rgba(62,207,110,.07)' : 'rgba(233,180,70,.08)',
      border: `1px solid ${stane ? 'rgba(62,207,110,.25)' : 'rgba(233,180,70,.35)'}`,
    }}>
      <div role="status">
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
      </div>
      <span style={{ display: 'block', marginTop: 6, fontSize: 12, color: 'var(--muted)' }}>
        Procjena: {satiPoTemi} h po temi, a dio tjedana ostaje za ponavljanje i provjeru.
      </span>
      {onSatiPoTemi && (
        <div role="group" aria-label="Sati po temi" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 6, marginTop: 8 }}>
          <span style={{ fontSize: 13, color: 'var(--muted)', marginRight: 4 }}>Treba ti više ili manje?</span>
          {IZBOR_SATI_PO_TEMI.map((sati) => (
            <button key={sati} type="button" aria-pressed={sati === satiPoTemi} onClick={() => onSatiPoTemi(sati)} style={{
              minWidth: 52, minHeight: 44, borderRadius: 10, cursor: 'pointer', fontFamily: 'var(--fb)', fontSize: 14, fontWeight: 700,
              border: `1px solid ${sati === satiPoTemi ? 'rgba(75,123,255,.55)' : 'rgba(255,255,255,.14)'}`,
              background: sati === satiPoTemi ? 'rgba(75,123,255,.18)' : 'transparent',
              color: sati === satiPoTemi ? 'var(--text)' : 'var(--muted)',
            }}>{sati} h</button>
          ))}
        </div>
      )}
    </div>
  )
}
