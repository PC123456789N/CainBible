import { useState } from 'react'
import { botao } from '../components/ui'
import { exportar, lerJson } from '../ficha/arquivo'
import { novaFicha, type Ficha } from '../ficha/schema'
import { auth } from '../firebase/firebase'
import { useFichas } from '../store/useFichas'
import { useMesas } from '../store/useTables'
import { AssetsPage } from './sheet/AssetsPage'
import { CombatPage } from './sheet/CombatPage'
import { MainPage } from './sheet/MainPage'
import { StoryPage } from './sheet/StoryPage'

const TABS = [['Ficha', MainPage], ['Combate', CombatPage], ['Posses', AssetsPage], ['História', StoryPage]] as const

export function CharSheet({ id, onVoltar }: { id: string; onVoltar: () => void }) {
  const data = useFichas((s) => s.fichas[id])
  const alterar = useFichas((s) => s.alterar)
  const meta = useFichas((s) => s.meta[id])
  const mesas = useMesas((s) => s.mesas)

  const uid = auth.currentUser?.uid ?? ''
  const mesaAtual = meta?.tableId ? mesas[meta.tableId] : undefined
  const souDono = meta?.ownerId === uid
  const souMestre = !!mesaAtual?.masterIds.includes(uid)
  const podeEditar = souDono || souMestre
  const donoNome = !souDono && mesaAtual ? mesaAtual.memberNames[meta.ownerId] : ''

  const [tab, setTab] = useState(() => Number(localStorage.getItem(`aba:${id}`)) || 0)
  const Page = TABS[tab][1]
  const set = (fn: (f: Ficha) => void) => alterar(id, fn)

  async function importFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      const [first] = lerJson(await file.text())
      if (confirm('Substituir os dados desta ficha pelos do arquivo?')) set((f) => { Object.assign(f, first, { id }) })
    } catch (e) {
      alert((e as Error).message)
    }
  }

  function clear() {
    if (confirm('Limpar todos os campos? Isso não pode ser desfeito.')) set((f) => { Object.assign(f, novaFicha(''), { id }) })
  }

  return (
    <div className="mx-auto max-w-6xl pb-20 font-serif text-lg sm:pb-0">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b-4 border-red-900 bg-amber-50 p-3">
        <h2 className="mr-auto font-title text-2xl">
          {data.cabecalho.nome || 'Sem nome'} <small className="text-base text-stone-600">{data.cabecalho.cla}</small>
        </h2>
        {donoNome && <small className="text-base text-red-900">Ficha de {donoNome}</small>}
        {souDono && (
          <label className="flex items-center gap-2 text-sm">Mesa
            <select className="border border-stone-400 bg-transparent px-2 py-1.5" value={meta?.tableId ?? ''}
              onChange={(e) => useFichas.getState().vincular(id, e.target.value || null).catch(() => alert('Não foi possível mudar a mesa.'))}>
              <option value="">Nenhuma</option>
              {Object.values(mesas).map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </label>
        )}
        {souDono && meta?.tableId && (
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <input type="checkbox" className="size-4 accent-red-900" checked={meta.visivel}
              onChange={(e) => useFichas.getState().definirVisibilidade(id, e.target.checked).catch(() => alert('Não foi possível mudar a visibilidade.'))} />
            Visível para os jogadores
          </label>
        )}
        <button className={botao} onClick={onVoltar}>Voltar</button>
        {souDono && (
          <>
            <label className={botao}>Importar<input type="file" accept=".json" className="sr-only" onChange={(e) => importFile(e.target)} /></label>
            <button className={botao} onClick={clear}>Limpar</button>
          </>
        )}
        <button className={botao} onClick={() => exportar([data], data.cabecalho.nome || 'ficha')}>Exportar</button>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t-4 border-red-900 bg-amber-50 sm:static sm:border-t-0 sm:bg-transparent">
        {TABS.map(([name], i) => (
          <button key={name} aria-current={tab === i} onClick={() => { setTab(i); localStorage.setItem(`aba:${id}`, String(i)); scrollTo(0, 0) }}
            className={`flex-1 border-b-4 py-3 font-title sm:flex-none sm:px-5 ${tab === i ? 'border-red-900' : 'border-transparent text-stone-600'}`}>{name}</button>
        ))}
      </nav>

      {!podeEditar && (
        <p className="mt-3 border border-red-900 bg-stone-50 p-2 text-center text-sm">Você está vendo esta ficha em modo leitura.</p>
      )}
      <fieldset disabled={!podeEditar} className="mt-3 min-w-0 border-8 border-red-900 bg-amber-50 p-3 sm:p-6 **:disabled:text-stone-900">
        <Page f={data} set={set} />
      </fieldset>
    </div>
  )
}