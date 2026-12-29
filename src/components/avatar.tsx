import { useState } from 'react'

export function Avatar({ nome, foto, mestre, className = 'size-10' }: { nome: string; foto?: string; mestre?: boolean; className?: string }) {
  const [quebrada, setQuebrada] = useState('') // guarda a foto que falhou, para voltar à inicial
  if (foto && foto !== quebrada) {
    return (
      <img src={foto} alt="" referrerPolicy="no-referrer" onError={() => setQuebrada(foto)}
        className={`${className} shrink-0 rounded-full object-cover ${mestre ? 'border-2 border-red-900' : 'border border-stone-400'}`} />
    )
  }
  return (
    <span aria-hidden className={`flex ${className} shrink-0 items-center justify-center rounded-full font-title text-xl text-amber-50 ${mestre ? 'bg-red-900' : 'bg-stone-700'}`}>
      {nome.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}