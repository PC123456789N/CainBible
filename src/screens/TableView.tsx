import { useState } from 'react'
import { Switch } from '../components/switch'
import { botao, botaoPrincipal, Title, SubTitle } from '../components/ui'
import { auth } from '../firebase/firebase'
import { useFichas } from '../store/useFichas'
import { formatarCodigo, useMesas } from '../store/useTables'

const tentar = (p: Promise<unknown>) => p.catch(() => alert('Não foi possível concluir. Tente de novo.'))
const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`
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
  const eMestre = (m: string) => mesa.masterIds.includes(m)
  const mestre = eMestre(uid)

  const naMesa = Object.values(fichas).filter((f) => meta[f.id]?.tableId === id)
  const livres = Object.values(fichas).filter((f) => meta[f.id]?.ownerId === uid && !meta[f.id]?.tableId)
  const marcadas = sel.filter((fid) => livres.some((f) => f.id === fid))
  const membros = [...mesa.memberIds]
    .sort((a, b) => Number(eMestre(b)) - Number(eMestre(a))) // o mestre vem primeiro
    .map((m) => ({
      uid: m,
      nome: mesa.memberNames[m] ?? 'Sem nome',
      mestre: eMestre(m),
      fichas: naMesa.filter((f) => meta[f.id].ownerId === m),
    }))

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
        {mestre ? 'Você é o mestre' : 'Você é jogador'} · {plural(mesa.memberIds.length, 'membro', 'membros')}
      </p>

      <section className="space-y-4">
        <Title>Membros e fichas</Title>
        <ul className="grid items-start gap-4 lg:grid-cols-2">
          {membros.map((g) => {
            const eu = g.uid === uid
            const podeEditar = mestre || eu
            const n = g.fichas.length
            return (
              <li key={g.uid} className={`border border-l-8 border-red-900 ${eu ? 'bg-amber-50' : 'bg-stone-50'}`}>
                <div className="flex items-center gap-3 border-b border-stone-300 p-3">
                  <span aria-hidden className={`flex size-10 shrink-0 items-center justify-center rounded-full font-title text-xl text-amber-50 ${g.mestre ? 'bg-red-900' : 'bg-stone-700'}`}>
                    {g.nome.trim().charAt(0).toUpperCase() || '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <b className="font-serif text-lg wrap-break-word">{g.nome}</b>
                      <span className={`px-1.5 py-0.5 text-xs font-semibold tracking-wide uppercase ${g.mestre ? 'bg-red-900 text-amber-50' : 'border border-stone-600 text-stone-700'}`}>
                        {g.mestre ? 'Mestre' : 'Jogador'}
                      </span>
                      {eu && <span className="text-xs text-red-900">Você</span>}
                    </p>
                    {(podeEditar || n > 0) && (
                      <small className="text-stone-600">
                        {podeEditar ? plural(n, 'ficha', 'fichas') : plural(n, 'ficha visível', 'fichas visíveis')}
                      </small>
                    )}
                  </div>
                </div>

                <div className="space-y-2 p-3">
                  {!n && (
                    <p className="text-sm text-stone-600">
                      {eu ? 'Você ainda não adicionou fichas a esta mesa.' : mestre ? 'Nenhuma ficha na mesa.' : 'Nenhuma ficha visível para você.'}
                    </p>
                  )}
                  {g.fichas.map((f) => (
                    <div key={f.id} className="space-y-2 border border-stone-300 bg-amber-50 p-3">
                      <div className="flex flex-wrap items-start gap-2">
                        <div className="mr-auto min-w-0">
                          <b className="font-serif wrap-break-word">{f.cabecalho.nome || 'Sem nome'}</b>
                          <small className="block text-stone-600">{f.cabecalho.cla || 'Clã não definido'}, {f.geracao}ª geração</small>
                        </div>
                        {mestre && !eu && (
                          <span className={`px-1.5 py-0.5 text-xs ${meta[f.id].visivel ? 'border border-red-900 text-red-900' : 'bg-stone-200 text-stone-700'}`}>
                            {meta[f.id].visivel ? 'Visível para os jogadores' : 'Só você e o jogador veem'}
                          </span>
                        )}
                      </div>
                      {eu && (
                        <Switch label="Visível para os jogadores" checked={meta[f.id].visivel}
                          onChange={(v) => tentar(definirVisibilidade(f.id, v))} />
                      )}
                      <div className="flex flex-wrap gap-2">
                        <button className={botaoPrincipal} onClick={() => onAbrir(f.id)}>{podeEditar ? 'Abrir' : 'Ver'}</button>
                        {podeEditar && (
                          <button className={botao} onClick={() => confirm('Retirar esta ficha da mesa?') && tentar(vincular(f.id, null))}>Retirar</button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <section className="space-y-3">
        <SubTitle>Adicionar uma ficha sua</SubTitle>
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