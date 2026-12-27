import { useState } from 'react'
import { botao, botaoPrincipal, Title } from '../components/ui'
import { auth } from '../firebase/firebase'
import { useFichas } from '../store/useFichas'
import { formatarCodigo, useMesas } from '../store/useTables'

const tentar = (p: Promise<unknown>) => p.catch(() => alert('Não foi possível concluir. Tente de novo.'))
const cardBase = 'flex min-h-28 cursor-pointer flex-col gap-1 p-3 shadow-sm transition duration-150 hover:-translate-y-0.5 hover:shadow-md active:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 motion-reduce:transform-none motion-reduce:transition-none'

export function TableView({ id, onVoltar, onAbrir }: { id: string; onVoltar: () => void; onAbrir: (fichaId: string) => void }) {
  const mesa = useMesas((s) => s.mesas[id])
  const fichas = useFichas((s) => s.fichas)
  const meta = useFichas((s) => s.meta)
  const vincular = useFichas((s) => s.vincular)
  const definirVisibilidade = useFichas((s) => s.definirVisibilidade)
  const criar = useFichas((s) => s.criar)
  const [sel, setSel] = useState<string[]>([])
  const uid = auth.currentUser?.uid ?? ''
  const mestre = mesa.masterIds.includes(uid)

  const naMesa = Object.values(fichas).filter((f) => meta[f.id]?.tableId === id)
  const livres = Object.values(fichas).filter((f) => meta[f.id]?.ownerId === uid && !meta[f.id]?.tableId)
  const marcadas = sel.filter((fid) => livres.some((f) => f.id === fid))
  const grupos = mesa.memberIds
    .map((m) => ({ uid: m, nome: mesa.memberNames[m], fichas: naMesa.filter((f) => meta[f.id].ownerId === m) }))
    .filter((g) => mestre || g.uid === uid || g.fichas.length > 0) // jogador: as suas e as que foram liberadas

  const alternar = (fid: string) => setSel((atual) => (atual.includes(fid) ? atual.filter((x) => x !== fid) : [...atual, fid]))

  function adicionar() {
    tentar(Promise.all(marcadas.map((fid) => vincular(fid, id))).then(() => setSel([])))
  }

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
            {g.fichas.map((f) => {
              const podeEditar = mestre || g.uid === uid
              return (
                <div key={f.id} className="flex flex-wrap items-center gap-2 border border-l-8 border-red-900 bg-stone-50 p-3">
                  <div className="mr-auto">
                    <b className="font-serif">{f.cabecalho.nome || 'Sem nome'}</b>
                    <small className="block text-stone-600">{f.cabecalho.cla || 'Clã não definido'}, {f.geracao}ª geração</small>
                    {mestre && g.uid !== uid && (
                      <small className="block text-stone-600">{meta[f.id].visivel ? 'Visível para os outros jogadores' : 'Só você e o dono veem'}</small>
                    )}
                  </div>
                  {g.uid === uid && (
                    <label className="flex cursor-pointer items-center gap-2 text-sm">
                      <input type="checkbox" className="size-4 accent-red-900" checked={meta[f.id].visivel}
                        onChange={(e) => tentar(definirVisibilidade(f.id, e.target.checked))} />
                      Visível para os jogadores
                    </label>
                  )}
                  <button className={botaoPrincipal} onClick={() => onAbrir(f.id)}>{podeEditar ? 'Abrir' : 'Ver'}</button>
                  {podeEditar && (
                    <button className={botao} onClick={() => confirm('Retirar esta ficha da mesa?') && tentar(vincular(f.id, null))}>Retirar</button>
                  )}
                </div>
              )
            })}
          </div>
        ))}
      </section>

      <section className="space-y-3">
        <h3 className="font-title text-xl">Adicionar uma ficha sua</h3>
        <p className="text-sm text-stone-600">
          {mestre
            ? 'Suas fichas só aparecem para os jogadores se você marcar como visíveis.'
            : 'O mestre poderá ver e editar as fichas que você adicionar. Os outros jogadores só as veem se você marcar como visíveis.'}
        </p>
        {livres.length > 0 && <p className="text-sm text-stone-600">Selecione as fichas que você quer levar para esta mesa.</p>}

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {livres.map((f) => {
            const marcada = marcadas.includes(f.id)
            return (
              <button key={f.id} type="button" aria-pressed={marcada} onClick={() => alternar(f.id)}
                className={`${cardBase} relative items-start border border-l-8 border-red-900 text-left ${marcada ? 'bg-amber-100 outline-2 outline-red-900' : 'bg-stone-50 hover:bg-amber-50'}`}>
                <span aria-hidden className={`absolute top-3 right-3 flex size-5 items-center justify-center border-2 border-red-900 text-xs ${marcada ? 'bg-red-900 text-amber-50' : 'bg-amber-50'}`}>
                  {marcada ? '✓' : ''}
                </span>
                <b className="pr-8 font-serif text-lg wrap-break-word">{f.cabecalho.nome || 'Sem nome'}</b>
                <small className="text-stone-600">{f.cabecalho.cla || 'Clã não definido'}, {f.geracao}ª geração</small>
                <small className="text-red-900">{marcada ? 'Selecionada' : 'Clique para selecionar'}</small>
              </button>
            )
          })}

          <button type="button" onClick={() => onAbrir(criar())}
            className={`${cardBase} group items-center justify-center border-2 border-dashed border-red-900 bg-stone-50 text-center hover:bg-amber-50`}>
            <span aria-hidden className="text-3xl leading-none text-red-900 transition-transform group-hover:scale-125 motion-reduce:transition-none">+</span>
            <b className="font-serif text-lg">Criar ficha</b>
            <small className="text-stone-600">A nova ficha fica fora da mesa até você adicioná-la.</small>
          </button>
        </div>

        {livres.length > 0 && (
          <button className={botaoPrincipal} disabled={!marcadas.length} onClick={adicionar}>
            {marcadas.length > 1 ? `Adicionar ${marcadas.length} fichas à mesa` : 'Adicionar à mesa'}
          </button>
        )}
      </section>
    </div>
  )
}