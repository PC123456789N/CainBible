import { useEffect, useState } from 'react'
import { botao, botaoPrincipal } from '../components/ui'
import { exportar, lerJson } from '../ficha/arquivo'
import { novaFicha, type Ficha } from '../ficha/schema'
import { useFichas } from '../store/useFichas'
import { AssetsPage } from './sheet/AssetsPage'
import { CombatPage } from './sheet/CombatPage'
import { MainPage } from './sheet/MainPage'
import { StoryPage } from './sheet/StoryPage'

const TABS = [['Ficha', MainPage], ['Combate', CombatPage], ['Posses', AssetsPage], ['História', StoryPage]] as const
interface Props { id: string; editarAoAbrir: boolean; onVoltar: () => void }

export function CharSheet({ id, editarAoAbrir, onVoltar }: Props) {
  const saved = useFichas((s) => s.fichas[id])
  const alterar = useFichas((s) => s.alterar)
  const [draft, setDraft] = useState<Ficha | null>(() => (editarAoAbrir ? structuredClone(saved) : null))
  const [tab, setTab] = useState(0)
  const data = draft ?? saved
  const dirty = draft !== null && JSON.stringify(draft) !== JSON.stringify(saved)
  const Page = TABS[tab][1]
  const discard = () => !dirty || confirm('Descartar as alterações não salvas?')

  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', warn)
    return () => removeEventListener('beforeunload', warn)
  }, [dirty])

  function set(fn: (f: Ficha) => void) {
    const copy = structuredClone(data)
    fn(copy)
    setDraft(copy)
  }

  async function importFile(input: HTMLInputElement) {
    const file = input.files?.[0]
    input.value = ''
    if (!file) return
    try {
      const [first] = lerJson(await file.text())
      if (confirm('Substituir os dados desta ficha pelos do arquivo?')) setDraft({ ...first, id })
    } catch (e) {
      alert((e as Error).message)
    }
  }

  return (
    <div className="mx-auto max-w-9xl pb-20 font-serif text-lg sm:pb-0">
      <header className="sticky top-0 z-10 flex flex-wrap items-center gap-2 border-b-4 border-red-900 bg-amber-50 p-3">
        <h2 className="mr-auto font-title text-2xl">
          {data.cabecalho.nome || 'Sem nome'} <small className="text-base text-stone-600">{data.cabecalho.cla}</small>
        </h2>
        {dirty && <span role="status" className="text-sm text-red-900">Não salvo</span>}
        <button className={botao} onClick={() => discard() && onVoltar()}>Voltar</button>
        {draft ? (
          <>
            <button className={botaoPrincipal} onClick={() => { alterar(id, (f) => { Object.assign(f, draft) }); setDraft(null) }}>Salvar</button>
            <button className={botao} onClick={() => discard() && setDraft(null)}>Cancelar</button>
            <label className={botao}>Importar<input type="file" accept=".json" className="sr-only" onChange={(e) => importFile(e.target)} /></label>
            <button className={botao} onClick={() => confirm('Limpar todos os campos?') && setDraft({ ...novaFicha(''), id })}>Limpar</button>
          </>
        ) : (
          <button className={botaoPrincipal} onClick={() => setDraft(structuredClone(saved))}>Editar</button>
        )}
        <button className={botao} onClick={() => exportar([data], data.cabecalho.nome || 'ficha')}>Exportar</button>
      </header>

      <nav className="fixed inset-x-0 bottom-0 z-10 flex border-t-4 border-red-900 bg-amber-50 sm:static sm:border-t-0 sm:bg-transparent">
        {TABS.map(([name], i) => (
          <button key={name} aria-current={tab === i} onClick={() => { setTab(i); scrollTo(0, 0) }}
            className={`flex-1 border-b-4 py-3 font-title sm:flex-none sm:px-5 ${tab === i ? 'border-red-900' : 'border-transparent text-stone-600'}`}>{name}</button>
        ))}
      </nav>

      <fieldset disabled={!draft} className="mt-3 min-w-0 border-8 border-red-900 bg-amber-50 p-3 sm:p-6">
        <Page f={data} set={set} />
      </fieldset>
    </div>
  )
}