import { useState, type FormEvent } from 'react'
import { botao, botaoPrincipal, Title } from '../components/ui'
import { auth } from '../firebase/firebase'
import { useFichas } from '../store/useFichas'
import { formatarCodigo, useMesas } from '../store/useTables'

const campo = 'min-w-0 flex-1 border border-stone-400 bg-transparent px-2 py-1.5'
const tentar = (p: Promise<unknown>) => p.catch((e: Error) => alert(e.message))

export function Mesas({ onAbrirMesa }: { onAbrirMesa: (id: string) => void }) {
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
          const naMesa = Object.values(fichas).filter((f) => meta[f.id]?.tableId === m.id && (mestre || meta[f.id].ownerId === uid))
          return (
            <li key={m.id} className="flex flex-col gap-3 border border-l-8 border-red-900 bg-stone-50 p-4">
              <div className="flex-1">
                <h3 className="font-serif text-lg wrap-break-word">{m.name}</h3>
                <p className="text-sm text-red-900">{mestre ? 'Você é o mestre' : 'Você é jogador'}</p>
                <p className="text-sm text-stone-600">{Object.values(m.memberNames).join(', ')}</p>
                {mestre && <p className="mt-2 text-sm">Código: <b className="tracking-wider">{formatarCodigo(m.id)}</b></p>}
                <p className="mt-2 text-sm">{mestre ? 'Fichas na mesa' : 'Suas fichas na mesa'}: {naMesa.length}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className={botaoPrincipal} onClick={() => onAbrirMesa(m.id)}>Abrir mesa</button>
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