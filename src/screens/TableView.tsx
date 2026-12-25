import { useState } from 'react'
import { botao, botaoPrincipal, Title } from '../components/ui'
import { auth } from '../firebase/firebase'
import { useFichas } from '../store/useFichas'
import { formatarCodigo, useMesas } from '../store/useTables'

const tentar = (p: Promise<unknown>) => p.catch(() => alert('Não foi possível concluir. Tente de novo.'))

export function TableView({ id, onVoltar, onAbrir }: { id: string; onVoltar: () => void; onAbrir: (fichaId: string) => void }) {
  const mesa = useMesas((s) => s.mesas[id])
  const fichas = useFichas((s) => s.fichas)
  const meta = useFichas((s) => s.meta)
  const vincular = useFichas((s) => s.vincular)
  const [escolhida, setEscolhida] = useState('')
  const uid = auth.currentUser?.uid ?? ''
  const mestre = mesa.masterIds.includes(uid)

  const naMesa = Object.values(fichas).filter((f) => meta[f.id]?.tableId === id)
  const livres = Object.values(fichas).filter((f) => meta[f.id]?.ownerId === uid && !meta[f.id]?.tableId)
  const grupos = mesa.memberIds
    .map((m) => ({ uid: m, nome: mesa.memberNames[m], fichas: naMesa.filter((f) => meta[f.id].ownerId === m) }))
    .filter((g) => mestre || g.uid === uid) // o jogador só enxerga as próprias fichas

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-2">
        <button className={botao} onClick={onVoltar}>Voltar</button>
        {mestre && (
          <>
            <span className="ml-auto text-sm">Código: <b className="tracking-wider">{formatarCodigo(mesa.id)}</b></span>
            <button className={botao} onClick={() => tentar(navigator.clipboard.writeText(formatarCodigo(mesa.id)))}>Copiar código</button>
          </>
        )}
      </div>

      <Title>{mesa.name}</Title>
      <p className="text-center text-sm text-stone-600">
        {mestre ? 'Você é o mestre. ' : 'Você é jogador. '}
        Membros: {mesa.memberIds.map((m) => mesa.memberNames[m] + (mesa.masterIds.includes(m) ? ' (mestre)' : '')).join(', ')}
      </p>

      <section className="space-y-4">
        <h3 className="font-title text-xl">Fichas na mesa</h3>
        {grupos.map((g) => (
          <div key={g.uid} className="space-y-2">
            <h4 className="text-sm text-red-900">{g.nome}</h4>
            {!g.fichas.length && <p className="text-sm text-stone-600">Nenhuma ficha na mesa.</p>}
            {g.fichas.map((f) => (
              <div key={f.id} className="flex flex-wrap items-center gap-2 border border-l-8 border-red-900 bg-stone-50 p-3">
                <div className="mr-auto">
                  <b className="font-serif">{f.cabecalho.nome || 'Sem nome'}</b>
                  <small className="block text-stone-600">{f.cabecalho.cla || 'Clã não definido'}, {f.geracao}ª geração</small>
                </div>
                <button className={botaoPrincipal} onClick={() => onAbrir(f.id)}>Abrir</button>
                <button className={botao} onClick={() => confirm('Retirar esta ficha da mesa?') && tentar(vincular(f.id, null))}>Retirar</button>
              </div>
            ))}
          </div>
        ))}
      </section>

      <section className="space-y-2">
        <h3 className="font-title text-xl">Adicionar uma ficha sua</h3>
        {livres.length ? (
          <div className="flex gap-2">
            <select aria-label="Ficha para adicionar" className="min-w-0 flex-1 border border-stone-400 bg-transparent px-2 py-1.5"
              value={escolhida} onChange={(e) => setEscolhida(e.target.value)}>
              <option value="">Escolha uma ficha</option>
              {livres.map((f) => <option key={f.id} value={f.id}>{f.cabecalho.nome || 'Sem nome'}</option>)}
            </select>
            <button className={botaoPrincipal} disabled={!escolhida} onClick={() => tentar(vincular(escolhida, id).then(() => setEscolhida('')))}>Adicionar</button>
          </div>
        ) : (
          <p className="text-sm text-stone-600">Você não tem fichas livres. Cada ficha fica em uma mesa por vez.</p>
        )}
      </section>
    </div>
  )
}