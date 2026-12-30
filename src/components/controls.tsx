import { useContext, useState, useEffect, useRef, type ReactNode } from 'react'
import { novoId, type Ficha } from '../ficha/schema'
import { botao, Title } from './ui'
import { Impressao } from './impressao'

export type PageProps = { f: Ficha; set: (fn: (f: Ficha) => void) => void }
export const line = 'w-full min-w-0 border-b border-stone-900 bg-transparent py-1'

export function Section({ title, children, className = '' }: { title: string; children: ReactNode; className?: string }) {
  const imprimindo = useContext(Impressao)
  const key = `secao:${title}`
  const [open, setOpen] = useState(() => localStorage.getItem(key) !== 'false')

  return (
    <details open={imprimindo || open} className={`group ${className}`}
      onToggle={(e) => {
        if (imprimindo) return // na captura, tudo abre sem mexer nas suas preferências
        setOpen(e.currentTarget.open)
        localStorage.setItem(key, String(e.currentTarget.open))
      }}>
      <summary className="cursor-pointer list-none select-none focus-visible:outline-2 focus-visible:outline-red-700 [&::-webkit-details-marker]:hidden">
        <Title>
          {title}{' '}
          {!imprimindo && <span aria-hidden className="inline-block text-red-900 transition-transform group-not-open:-rotate-90">▾</span>}
        </Title>
      </summary>
      <div className="space-y-2 pt-2">{children}</div>
    </details>
  )
}

export const Sub = ({ children }: { children: ReactNode }) => <h3 className="text-center font-title text-lg uppercase">{children}</h3>

export function Dots({ label, value, max = 6, square, onChange }: { label: string; value: number; max?: number; square?: boolean; onChange: (v: number) => void }) {
  return (
    <span className={max >= 10 ? 'grid w-fit grid-cols-10 gap-1' : 'flex shrink-0 gap-1'}>
      {Array.from({ length: max }, (_, i) => i + 1).map((i) => (
        <button key={i} type="button" aria-label={`${label} ${i}`} aria-pressed={i <= value}
          onClick={() => onChange(value === i ? i - 1 : i)}
          className={`size-5 border border-stone-900 sm:size-3.5 ${square ? '' : 'rounded-full'} ${i <= value ? 'bg-stone-900' : ''}`} />
      ))}
    </span>
  )
}

export const Field = ({ label, value, onChange }: { label: string; value: string | number; onChange: (v: string) => void }) => (
  <label className="flex items-end gap-2">
    <span className="shrink-0">{label}:</span>
    <input className={line} value={value} onChange={(e) => onChange(e.target.value)} />
  </label>
)

export function Area({ label, value, onChange, rows = 3 }: { label: string; value: string; onChange: (v: string) => void; rows?: number }) {
  const imprimindo = useContext(Impressao)
  const ref = useRef<HTMLTextAreaElement>(null)

  useEffect(() => {
    const el = ref.current
    if (!el) return
    const key = `altura:${label}`
    el.style.height = localStorage.getItem(key) ?? ''
    // o navegador só preenche style.height quando o usuário redimensiona
    const observer = new ResizeObserver(() => {
      if (el.style.height) localStorage.setItem(key, el.style.height)
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [label])

  // na impressão, texto corrido: uma caixa de texto cortaria o que passa da altura
  if (imprimindo) {
    return <div aria-label={label} className="min-h-12 border border-stone-400 p-2 wrap-break-word whitespace-pre-wrap">{value}</div>
  }

  return (
    <textarea ref={ref} aria-label={label} rows={rows} value={value} onChange={(e) => onChange(e.target.value)}
      className="block w-full resize-y border border-stone-400 bg-transparent p-2" />
  )
}

// linhas em branco como no papel; a linha só vira dado quando você escreve nela
const pad = <T extends { id: string }>(items: T[], min: number, blank: Omit<T, 'id'>) =>
  [...items, ...Array.from({ length: Math.max(0, min - items.length) }, () => ({ ...blank, id: '' }) as T)]

function edit<T extends { id: string }>(items: T[], i: number, blank: Omit<T, 'id'>, patch: Partial<T>) {
  const copy = [...items]
  while (copy.length <= i) copy.push({ ...blank, id: novoId() } as T)
  copy[i] = { ...copy[i], ...patch }
  return copy
}

type ListProps<T> = { items: T[]; min: number; blank: Omit<T, 'id'>; onChange: (items: T[]) => void }

export function Traits<T extends { id: string; nome: string; valor: number }>({ label, items, min, blank, onChange, max = 6, className = '' }: ListProps<T> & { label: string; max?: number; className?: string }) {
  return (
    <div className={className}>
      {pad(items, min, blank).map((t, i) => (
        <div key={i} className="flex min-h-10 items-center gap-2">
          <input aria-label={`${label} ${i + 1}`} className={line} value={t.nome}
            onChange={(e) => onChange(edit(items, i, blank, { nome: e.target.value } as Partial<T>))} />
          <Dots label={t.nome || label} max={max} value={t.valor}
            onChange={(v) => onChange(edit(items, i, blank, { valor: v } as Partial<T>))} />
        </div>
      ))}
    </div>
  )
}

export type Column = { key: string; title: string }

export function Table<T extends { id: string }>({ columns, items, min, blank, onChange, addable }: ListProps<T> & { columns: Column[]; addable?: boolean }) {
  return (
    <div className="overflow-x-auto">
      <table className="w-full" style={{ minWidth: columns.length * 90 }}>
        <thead><tr>{columns.map((c) => <th key={c.key} className="font-title font-normal uppercase">{c.title}</th>)}</tr></thead>
        <tbody>
          {pad(items, min, blank).map((row, i) => (
            <tr key={i}>
              {columns.map((c) => (
                <td key={c.key} className="px-1">
                  <input aria-label={`${c.title} ${i + 1}`} className={line}
                    value={String((row as Record<string, unknown>)[c.key] || '')}
                    onChange={(e) => onChange(edit(items, i, blank, { [c.key]: e.target.value } as Partial<T>))} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {addable && !useContext(Impressao) && (
        <button type="button" className={`${botao} mt-2 print:hidden`}
          onClick={() => onChange(edit(items, Math.max(items.length, min), blank, {}))}>Adicionar linha</button>
      )}
    </div>
  )
}