import { botao, botaoPrincipal, Title } from '../components/ui'
import { exportar, lerJson } from '../ficha/arquivo'
import { useFichas } from '../store/useFichas'
import { Mesas } from './Table'
import { useMesas } from '../store/useTables'

export function Lobby({ onAbrir, onAbrirMesa }: { onAbrir: (id: string) => void; onAbrirMesa: (id: string) => void }) {
  const { fichas, meta, uid, criar, duplicar, excluir, importar } = useFichas()
  const mesas = useMesas((s) => s.mesas)
  const todas = Object.values(fichas).filter((f) => meta[f.id]?.ownerId === uid)

  function novaFicha() {
    onAbrir(criar())
  }

  async function aoImportar(input: HTMLInputElement) {
    const arquivo = input.files?.[0]
    if (!arquivo) return
    try {
      importar(lerJson(await arquivo.text()))
    } catch (e) {
      alert((e as Error).message)
    }
    input.value = ''
  }

  return (
    <div className="space-y-6">
      <header className="space-y-4 text-center">
        <h1 className="font-serif text-4xl text-red-900 sm:text-5xl">A Idade das Trevas</h1>
        <div className="flex flex-wrap justify-center gap-2">
          <button className={botaoPrincipal} onClick={novaFicha}>Criar ficha</button>
          <label className={`${botao} focus-within:outline-2 focus-within:outline-red-700`}>
            Importar ficha
            <input type="file" accept=".json" className="sr-only" onChange={(e) => aoImportar(e.target)} />
          </label>
          <button className={botao} disabled={!todas.length} onClick={() => exportar(todas, 'todas-as-fichas')}>
            Exportar todas
          </button>
        </div>
      </header>

      <Title>Suas fichas</Title>

      {!todas.length && <p className="text-center">Nenhuma ficha ainda. Crie uma ou importe um arquivo JSON.</p>}

      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {todas.map((f) => {
          const nome = f.cabecalho.nome || 'Sem nome'
          const mesa = mesas[meta[f.id]?.tableId ?? '']
          return (
            <li key={f.id} className="flex flex-col gap-3 border border-l-8 border-red-900 bg-stone-50 p-4">
              <div className="flex-1">
                <h3 className="font-serif text-lg wrap-break-word">{nome}</h3>
                {mesa && <p className="text-sm text-red-900">Mesa: {mesa.name}</p>}
                <p className="text-sm text-stone-600">{f.cabecalho.cla || 'Clã não definido'}, {f.geracao}ª geração</p>
                <p className="text-sm text-stone-600">{f.cabecalho.conceito}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <button className={botaoPrincipal} onClick={() => onAbrir(f.id)}>Abrir</button>
                <button className={botao} onClick={() => duplicar(f.id)}>Duplicar</button>
                <button className={botao} onClick={() => exportar([f], nome)}>Exportar</button>
                <button className={botao} onClick={() => confirm(`Excluir a ficha "${nome}"?`) && excluir(f.id)}>Excluir</button>
              </div>
            </li>
          )
        })}
      </ul>
      <Mesas onAbrirMesa={onAbrirMesa}/>

    </div>
  )
}