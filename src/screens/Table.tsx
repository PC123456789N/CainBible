import { useState, type FormEvent } from 'react'
import { botao, botaoPrincipal, Title } from '../components/ui'
import { auth } from '../firebase/firebase'
import { formatarCodigo, useMesas } from '../store/useTables'
import { useFichas } from '../store/useFichas'

const campo = 'min-w-0 flex-1 border border-stone-400 bg-transparent px-2 py-1.5'
const tentar = (p: Promise<unknown>) => p.catch((e: Error) => alert(e.message))

export function Mesas({ onAbrir }: { onAbrir: (id: string) => void }) {
  const fichas = useFichas((s) => s.fichas)
  const meta = useFichas((s) => s.meta)

  const { mesas, criar, entrar, sair, excluir } = useMesas()
  const [nome, setNome] = useState('')
  const [codigo, setCodigo] = useState('')
  const uid = auth.currentUser?.uid ?? ''
  const lista = Object.values(mesas)

  function aoCriar(e: FormEvent) {
    e.preventDefault()
    tentar(criar(nome).then(() => setNome('')))
  }

  function aoEntrar(e: FormEvent) {
    e.preventDefault()
    tentar(entrar(codigo).then(() => setCodigo('')))
  }

  return (
    <section className="space-y-4">
      <Title>Mesas</Title>
      <div className="grid gap-3 md:grid-cols-2">
        <form onSubmit={aoCriar} className="flex gap-2">
          <input aria-label="Nome da nova mesa" placeholder="Nome da nova mesa" maxLength={60} className={campo}
            value={nome} onChange={(e) => setNome(e.target.value)} />
          <button className={botaoPrincipal}>Criar mesa</button>
        </form>
        <form onSubmit={aoEntrar} className="flex gap-2">
          <input aria-label="Código da mesa" placeholder="Código da mesa" maxLength={11} className={`${campo} uppercase`}
            value={codigo} onChange={(e) => setCodigo(e.target.value)} />
          <button className={botao}>Entrar</button>
        </form>
      </div>

      {!lista.length && <p className="text-center text-stone-600">Você ainda não participa de nenhuma mesa.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {lista.map((m) => {
          const mestre = m.masterIds.includes(uid)
          const naMesa = Object.values(fichas).filter((f) => meta[f.id]?.tableId === m.id)
          return (
            <li key={m.id} className="flex flex-col gap-3 border border-l-8 border-red-900 bg-stone-50 p-4">
              <div className="flex-1">
                <h3 className="font-serif text-lg wrap-break-word">{m.name}</h3>
                <p className="text-sm text-red-900">{mestre ? 'Você é o mestre' : 'Você é jogador'}</p>
                <p className="text-sm text-stone-600">{Object.values(m.memberNames).join(', ')}</p>
                {mestre && <p className="mt-2 text-sm">Código: <b className="tracking-wider">{formatarCodigo(m.id)}</b></p>}
                {naMesa.length > 0 && (
                  <ul className="mt-3 space-y-2 text-sm">
                    {naMesa.map((f) => (
                      <li key={f.id} className="flex items-center justify-between gap-2 border-t border-stone-300 pt-2">
                        <span className="wrap-break-word">
                          {f.cabecalho.nome || 'Sem nome'}
                          <small className="block text-stone-600">{m.memberNames[meta[f.id].ownerId]}</small>
                        </span>
                        <button className={botao} onClick={() => onAbrir(f.id)}>Abrir</button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {mestre ? (
                  <>
                    <button className={botao} onClick={() => tentar(navigator.clipboard.writeText(formatarCodigo(m.id)))}>Copiar código</button>
                    <button className={botao} onClick={() => confirm(`Excluir a mesa "${m.name}"?`) && tentar(excluir(m.id))}>Excluir</button>
                  </>
                ) : (
                  <button className={botao} onClick={() => confirm(`Sair da mesa "${m.name}"?`) && tentar(sair(m.id))}>Sair</button>
                )}
              </div>
            </li>
          )
        })}
      </ul>
    </section>
  )
}