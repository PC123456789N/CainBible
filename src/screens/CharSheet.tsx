import { useEffect, useRef, useState } from 'react'
import { Impressao } from '../components/impressao'
import { gerarPdf } from '../components/exportpdf'
import { Switch } from '../components/switch'
import { botao } from '../components/ui'
import { exportar } from '../ficha/arquivo'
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
  const [exportando, setExportando] = useState(false)
  const raiz = useRef<HTMLDivElement>(null)
  const Page = TABS[tab][1]
  const set = (fn: (f: Ficha) => void) => alterar(id, fn)

  // quando o botão é clicado, as 4 páginas são montadas fora da tela, fotografadas e juntadas no PDF
  useEffect(() => {
    if (!exportando) return
    let cancelado = false
    ;(async () => {
      try {
        await document.fonts.ready
        await new Promise((r) => setTimeout(r, 300)) // deixa o React terminar de desenhar
        if (cancelado || !raiz.current) return
        await gerarPdf(raiz.current, `${data.cabecalho.nome || 'ficha'}.pdf`)
      } catch {
        alert('Não foi possível gerar o PDF. Tente de novo.')
      } finally {
        if (!cancelado) setExportando(false)
      }
    })()
    return () => { cancelado = true }
  }, [exportando, data.cabecalho.nome])

  function clear() {
    if (confirm('Limpar todos os campos? Isso não pode ser desfeito.')) set((f) => { Object.assign(f, novaFicha(''), { id }) })
  }

  return (
    <>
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
            <div>
              <Switch
                checked={meta.visivel}
                label="Visível para os jogadores"
                onChange={(v) =>
                  useFichas.getState().definirVisibilidade(id, v)
                    .catch(() => alert('Não foi possível mudar a visibilidade.'))
                }
              />
            </div>
          )}
          <button className={botao} onClick={onVoltar}>Voltar</button>
          {souDono && <button className={botao} onClick={clear}>Limpar</button>}
          <button className={botao} onClick={() => exportar([data], data.cabecalho.nome || 'ficha')}>Exportar JSON</button>
          <button className={botao} disabled={exportando} onClick={() => setExportando(true)}>
            {exportando ? 'Gerando PDF…' : 'Exportar PDF'}
          </button>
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

      {exportando && (
        <Impressao.Provider value>
          <div ref={raiz} aria-hidden
            className="pointer-events-none fixed top-0 left-0 -z-50 w-[1152px] space-y-8 [&_button[aria-expanded]]:hidden [&_button[aria-label$='sangue']]:hidden">
            {TABS.map(([nome, P]) => (
              <div key={nome} data-pagina-pdf className="bg-amber-50 pb-1 font-serif text-lg text-stone-900">
                <header className="border-b-4 border-red-900 p-3">
                  <h2 className="font-title text-2xl">
                    {data.cabecalho.nome || 'Sem nome'} <small className="text-base text-stone-600">{data.cabecalho.cla}</small>
                    <small className="text-base text-red-900"> · {nome}</small>
                  </h2>
                </header>
                <div className="mt-3 border-8 border-red-900 bg-amber-50 p-6">
                  <P f={data} set={set} />
                </div>
              </div>
            ))}
          </div>
        </Impressao.Provider>
      )}
    </>
  )
}