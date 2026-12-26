'use client'
import { useEffect, useRef } from 'react'

const FOKUS = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Tipkovnica i fokus modalnog dijaloga: fokus ulazi u dijalog, Tab ostaje u njemu,
 * Escape ga zatvara, a po zatvaranju se fokus vraća na element koji ga je otvorio.
 * Vraćeni ref ide na element s role="dialog" i tabIndex={-1}.
 */
export function useDijalog(onClose, otvoren = true) {
  const ref = useRef(null)
  const zatvori = useRef(onClose)
  useEffect(() => { zatvori.current = onClose })

  useEffect(() => {
    if (!otvoren) return
    const prije = document.activeElement
    ref.current?.focus()

    const naTipku = (e) => {
      const dijalog = ref.current
      if (!dijalog) return
      if (e.key === 'Escape') {
        e.preventDefault()
        zatvori.current()
        return
      }
      if (e.key !== 'Tab') return
      const elementi = [...dijalog.querySelectorAll(FOKUS)]
      if (!elementi.length) { e.preventDefault(); return }
      const prvi = elementi[0]
      const zadnji = elementi[elementi.length - 1]
      const aktivan = document.activeElement
      if (e.shiftKey && (aktivan === prvi || aktivan === dijalog || !dijalog.contains(aktivan))) {
        e.preventDefault(); zadnji.focus()
      } else if (!e.shiftKey && (aktivan === zadnji || !dijalog.contains(aktivan))) {
        e.preventDefault(); prvi.focus()
      }
    }
    document.addEventListener('keydown', naTipku)
    return () => {
      document.removeEventListener('keydown', naTipku)
      if (prije instanceof HTMLElement) prije.focus()
    }
  }, [otvoren])

  return ref
}
