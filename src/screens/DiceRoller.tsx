import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { novoId } from '../ficha/schema'
import { auth, db } from '../firebase/firebase'
import { useMesas } from '../store/useTables'
import { botaoPrincipal } from '../components/ui'
import { rolarExpressao, total, type Dado, type Rolagem } from '../components/dice'
import { Switch } from '../components/switch'

const PUBLICA_KEY = 'dados-publica'
const ORDENAR_KEY = 'dados-ordenar'

// agrupa os dados do mesmo tipo; com "ordenar", junta todos do mesmo tipo e põe do maior para o menor
function agrupar(dados: Dado[], ordenar: boolean) {
  const grupos: { lados: number; valores: number[] }[] = []
  for (const d of dados) {
    const ultimo = grupos[grupos.length - 1]
    const alvo = ordenar ? grupos.find((g) => g.lados === d.lados) : ultimo?.lados === d.lados ? ultimo : undefined
    if (alvo) alvo.valores.push(d.valor)
    else grupos.push({ lados: d.lados, valores: [d.valor] })
  }
  if (ordenar) grupos.forEach((g) => g.valores.sort((a, b) => b - a))
  return grupos
}

export function DiceRoller({ tableId, personagem }: { tableId: string | null; personagem: string }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
  const [publica, setPublica] = useState(() => localStorage.getItem(PUBLICA_KEY) !== 'false')
  const [ordenar, setOrdenar] = useState(() => localStorage.getItem(ORDENAR_KEY) === 'true')
  const [locais, setLocais] = useState<Rolagem[]>([]) // só nesta aba: o F5 apaga
  const [remotas, setRemotas] = useState<Rolagem[]>([])
  const [vista, setVista] = useState(0)
  const fim = useRef<HTMLDivElement>(null)
  const mesa = useMesas((s) => (tableId ? s.mesas[tableId] : undefined))
  const user = auth.currentUser
  const uid = user?.uid ?? ''

  useEffect(() => {
    setRemotas([])
    setErro('')
    if (!tableId) return
    let primeira = true
    return onSnapshot(
      query(collection(db, 'Tables', tableId, 'Rolls'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        const lista = snap.docs.map((d): Rolagem => {
          const x = d.data()
          return { id: d.id, uid: x.uid, nome: x.nome, personagem: x.personagem, expressao: x.expressao, dados: x.dados as Dado[], fixo: x.fixo ?? 0, quando: x.createdAt?.toMillis() ?? Date.now() }
        }).reverse()
        setRemotas(lista)
        if (primeira) { // o histórico que já existia não conta como novidade
          primeira = false
          setVista(Math.max(0, ...lista.map((r) => r.quando)))
        }
      },
      () => setRemotas([]), // acontece, por exemplo, quando a mesa é excluída
    )
  }, [tableId])

  // rolagens locais só aparecem no lugar onde foram feitas: na mesma mesa, ou fora de mesa
  const locaisAqui = locais.filter((r) => (r.mesa ?? null) === tableId)
  const mensagens = tableId ? [...remotas, ...locaisAqui].sort((a, b) => a.quando - b.quando) : locaisAqui
  useEffect(() => { if (aberto) setVista(Math.max(0, ...remotas.map((r) => r.quando))) }, [aberto, remotas])
  useEffect(() => { if (aberto) fim.current?.scrollIntoView({ block: 'end' }) }, [aberto, mensagens.length])

  const naoLidas = aberto ? 0 : remotas.filter((r) => r.quando > vista && r.uid !== uid).length

  function mudarPublica(valor: boolean) {
    setPublica(valor)
    localStorage.setItem(PUBLICA_KEY, String(valor))
  }

  function mudarOrdenar(valor: boolean) {
    setOrdenar(valor)
    localStorage.setItem(ORDENAR_KEY, String(valor))
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    const r = rolarExpressao(texto)
    if ('erro' in r) return setErro(r.erro)
    setErro('')
    const base = { uid, nome: user?.displayName || 'Jogador', personagem, ...r }
    if (tableId && publica) {
      addDoc(collection(db, 'Tables', tableId, 'Rolls'), { ...base, createdAt: serverTimestamp() })
        .catch(() => setErro('Não foi possível enviar a rolagem para a mesa.'))
    } else {
      setLocais((l) => [...l.slice(-99), { ...base, id: novoId(), quando: Date.now(), mesa: tableId, privada: !!tableId }])
    }
    setTexto('')
  }

  return (
    <div className={`fixed top-0 right-0 z-30 flex h-dvh transition-transform duration-200 motion-reduce:transition-none ${aberto ? 'translate-x-0' : 'translate-x-[calc(100%-2.25rem)]'}`}>
      <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} aria-controls="painel-dados"
        aria-label={`Rolador de dados${naoLidas ? `, ${naoLidas} novas` : ''}`}
        className="flex w-9 cursor-pointer flex-col items-center gap-2 self-center border-y-2 border-l-2 border-red-900 bg-amber-50 py-4 text-red-900 shadow-md hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700">
        <span aria-hidden className="text-xl leading-none">{aberto ? '›' : '‹'}</span>
        <span aria-hidden className="font-title [writing-mode:vertical-rl]">Dados</span>
        {naoLidas > 0 && (
          <span aria-hidden className="flex size-5 items-center justify-center rounded-full bg-red-900 text-xs text-amber-50">{naoLidas}</span>
        )}
      </button>

      <aside id="painel-dados" aria-label="Rolador de dados" inert={!aberto}
        className="flex h-full w-[min(20rem,calc(100vw-2.25rem))] flex-col border-l-4 border-red-900 bg-amber-50 shadow-xl">
        <header className="border-b border-stone-300 p-3">
          <h2 className="font-title text-xl">Dados</h2>
          <p className="text-sm text-stone-600">
            {tableId ? `Chat da mesa ${mesa?.name ?? ''}` : 'Só você vê estas rolagens. Elas não são salvas, e recarregar a página apaga.'}
          </p>
        </header>

        <div role="log" aria-live="polite" className="flex-1 space-y-3 overflow-y-auto p-3">
          {!mensagens.length && <p className="text-sm text-stone-600 text-center">Nenhum dado foi rolado.</p>}
          {mensagens.map((r) => {
            const oculta = !!r.privada
            const caixa = oculta
              ? 'border-2 border-dashed border-stone-500 bg-stone-200'
              : r.uid === uid
                ? 'border border-red-900 bg-amber-100'
                : 'border border-stone-300 bg-stone-50'
            return (
              <div key={r.id} className={`p-2 text-sm ${caixa}`}>
                <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-stone-600">
                  {oculta && <span className="bg-stone-600 px-1.5 py-0.5 font-semibold tracking-wide text-amber-50 uppercase">Oculta</span>}
                  <span>
                    {r.nome}{r.personagem && ` (${r.personagem})`} · {new Date(r.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
                    {oculta && ' · só você vê'}
                  </span>
                </p>
                <p className="font-semibold">{r.expressao}</p>
                <div className="my-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                  {agrupar(r.dados, ordenar).map((g, i) => (
                    <span key={i} className="flex flex-wrap items-center gap-1">
                      <span className="text-xs text-stone-600">d{g.lados}</span>
                      {g.valores.map((v, j) => (
                        <span key={j} className={`flex min-w-7 items-center justify-center border px-1 py-0.5 font-semibold ${oculta ? 'border-dashed border-stone-600 bg-stone-100' : 'border-stone-900 bg-amber-50'}`}>{v}</span>
                      ))}
                    </span>
                  ))}
                  {r.fixo !== 0 && <span className="text-stone-600">{r.fixo > 0 ? '+' : '−'}{Math.abs(r.fixo)}</span>}
                </div>
                <p className="text-base font-semibold">Total: {total(r)}</p>
              </div>
            )
          })}
          <div ref={fim} />
        </div>

        <form onSubmit={enviar} className="space-y-2 border-t border-stone-300 p-3">
          {erro && <p role="alert" className="text-sm text-red-900">{erro}</p>}
          {tableId && (
            <div>
              <Switch label="Mostrar rolagens a mesa" checked={publica} onChange={mudarPublica} />
              {!publica && <p className="mt-1 text-xs text-stone-600">Com o botão desligado, as rolagens não são salvas.</p>}
            </div>
          )}
          <div className="flex gap-2">
            <input aria-label="Rolagem, por exemplo 1d10+5" placeholder="Ex.: 1d10+5" autoComplete="off" autoCapitalize="none" spellCheck={false}
              className="min-w-0 flex-1 border border-stone-400 bg-transparent px-2 py-1.5" value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button className={botaoPrincipal}>Rolar</button>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-sm">
            <Switch label="Ordem decrescente" checked={ordenar} onChange={mudarOrdenar} />
          </label>
          <p className="text-xs text-stone-600">Exemplos: 1d10, 2d6+3, 1d20-1, 1d8+1d4+2</p>
        </form>
      </aside>
    </div>
  )
}