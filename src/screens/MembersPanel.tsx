import { useState } from 'react'
import { auth } from '../firebase/firebase'
import { useMesas } from '../store/useTables'
import { Avatar } from '../components/avatar'

export function MembersPanel({ tableId }: { tableId: string | null }) {
  const [aberto, setAberto] = useState(false)
  const mesa = useMesas((s) => (tableId ? s.mesas[tableId] : undefined))
  const uid = auth.currentUser?.uid ?? ''

  if (!tableId || !mesa) return null

  const euMestre = mesa.masterIds.includes(uid)
  const membros = mesa.memberIds
    .map((m) => ({
      uid: m,
      nome: mesa.memberNames[m] ?? 'Sem nome',
      foto: mesa.memberPhotos?.[m],
      mestre: mesa.masterIds.includes(m),
    }))
    .filter((m) => euMestre || m.uid === uid || m.mestre) // jogador: você e o mestre; mestre: todos
    .sort((a, b) => Number(b.mestre) - Number(a.mestre) || a.nome.localeCompare(b.nome))
  const jogadores = membros.filter((m) => !m.mestre).length

  return (
    <div className={`fixed top-0 left-0 z-30 flex h-dvh transition-transform duration-200 motion-reduce:transition-none ${aberto ? 'translate-x-0' : '-translate-x-[calc(100%-2.25rem)]'}`}>
      <aside id="painel-membros" aria-label="Membros da mesa" inert={!aberto}
        className="flex h-full w-[min(20rem,calc(100vw-2.25rem))] flex-col border-r-4 border-red-900 bg-amber-50 shadow-xl">
        <header className="border-b border-stone-300 p-3">
          <h2 className="font-title text-xl">Jogadores</h2>
          <p className="text-sm text-stone-600">
            {mesa.name}{euMestre && ` · ${jogadores} ${jogadores === 1 ? 'jogador' : 'jogadores'}`}
          </p>
        </header>
        <ul className="flex-1 space-y-2 overflow-y-auto p-3">
          {membros.map((m) => (
            <li key={m.uid} className="flex items-center gap-3 border border-stone-300 bg-stone-50 p-2">
              <Avatar nome={m.nome} foto={m.foto} mestre={m.mestre} />
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-x-2">
                  <b className="font-serif wrap-break-word">{m.nome}</b>
                  {m.uid === uid && <span className="text-xs text-red-900">Você</span>}
                </p>
                <p className="text-xs text-stone-600">{m.mestre ? 'Mestre' : 'Jogador'}</p>
              </div>
            </li>
          ))}
          {euMestre && !jogadores && (
            <li className="text-sm text-stone-600">Ninguém entrou ainda. O código da mesa aparece na tela da mesa.</li>
          )}
        </ul>
      </aside>

      <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-controls="painel-membros"
        className="flex w-9 cursor-pointer flex-col items-center gap-2 self-center border-y-2 border-r-2 border-red-900 bg-amber-50 py-4 text-red-900 shadow-md hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">
        <span aria-hidden className="text-xl leading-none">{aberto ? '‹' : '›'}</span>
        <span aria-hidden className="font-title [writing-mode:vertical-rl]">Jogadores</span>
      </button>
    </div>
  )
}