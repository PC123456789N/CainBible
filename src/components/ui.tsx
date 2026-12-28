import type { ReactNode } from 'react'

const base = 'cursor-pointer border px-3 py-1.5 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-40'
export const botao = `${base} border-stone-400 hover:bg-stone-200`
export const botaoPrincipal = `${base} border-red-900 bg-red-900 text-stone-50 hover:bg-red-800`

export function Title({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex-1 border-y-4 border-double border-red-900 py-px" />
      <h2 className="font-serif text-xl">{children}</h2>
      <span className="flex-1 border-y-4 border-double border-red-900 py-px" />
    </div>
  )
}

export function SubTitle({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-3">
      <span className="flex-1 border-y-2 border-double border-red-900 py-px" />
      <h2 className="font-serif text-xl">{children}</h2>
      <span className="flex-1 border-y-2 border-double border-red-900 py-px" />
    </div>
  )
}