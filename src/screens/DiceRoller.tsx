import { addDoc, collection, limit, onSnapshot, orderBy, query, serverTimestamp } from 'firebase/firestore'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { novoId } from '../ficha/schema'
import { auth, db } from '../firebase/firebase'
import { useMesas } from '../store/useTables'
import { botaoPrincipal } from '../components/ui'
import { rolarExpressao, total, type Dado, type Rolagem } from '../components/dice'

// agrupa os dados seguidos do mesmo tipo, para mostrar "d10 [7] [3]  d4 [2]"
const agrupar = (dados: Dado[]) =>
  dados.reduce<{ lados: number; valores: number[] }[]>((acc, d) => {
    const ultimo = acc[acc.length - 1]
    if (ultimo && ultimo.lados === d.lados) ultimo.valores.push(d.valor)
    else acc.push({ lados: d.lados, valores: [d.valor] })
    return acc
  }, [])

export function DiceRoller({ tableId, personagem }: { tableId: string | null; personagem: string }) {
  const [aberto, setAberto] = useState(false)
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState('')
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

  const mensagens = tableId ? remotas : locais
  useEffect(() => { if (aberto) setVista(Math.max(0, ...remotas.map((r) => r.quando))) }, [aberto, remotas])
  useEffect(() => { if (aberto) fim.current?.scrollIntoView({ block: 'end' }) }, [aberto, mensagens.length])

  const naoLidas = aberto ? 0 : remotas.filter((r) => r.quando > vista && r.uid !== uid).length

  function enviar(e: FormEvent) {
    e.preventDefault()
    const r = rolarExpressao(texto)
    if ('erro' in r) return setErro(r.erro)
    setErro('')
    const base = { uid, nome: user?.displayName || 'Jogador', personagem, ...r }
    if (tableId) {
      addDoc(collection(db, 'Tables', tableId, 'Rolls'), { ...base, createdAt: serverTimestamp() })
        .catch(() => setErro('Não foi possível enviar a rolagem para a mesa.'))
    } else {
      setLocais((l) => [...l.slice(-49), { ...base, id: novoId(), quando: Date.now() }])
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
          {!mensagens.length && <p className="text-sm text-stone-600">Nenhuma rolagem ainda. Digite algo como 1d10+5 e aperte Rolar.</p>}
          {mensagens.map((r) => (
            <div key={r.id} className={`border p-2 text-sm ${r.uid === uid ? 'border-red-900 bg-amber-100' : 'border-stone-300 bg-stone-50'}`}>
              <p className="text-xs text-stone-600">
                {r.nome}{r.personagem && ` (${r.personagem})`} · {new Date(r.quando).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}
              </p>
              <p className="font-semibold">{r.expressao}</p>
              <div className="my-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                {agrupar(r.dados).map((g, i) => (
                  <span key={i} className="flex flex-wrap items-center gap-1">
                    <span className="text-xs text-stone-600">d{g.lados}</span>
                    {g.valores.map((v, j) => (
                      <span key={j} className="flex min-w-7 items-center justify-center border border-stone-900 bg-amber-50 px-1 py-0.5 font-semibold">{v}</span>
                    ))}
                  </span>
                ))}
                {r.fixo !== 0 && <span className="text-stone-600">{r.fixo > 0 ? '+' : '−'}{Math.abs(r.fixo)}</span>}
              </div>
              <p className="text-base font-semibold">Total: {total(r)}</p>
            </div>
          ))}
          <div ref={fim} />
        </div>

        <form onSubmit={enviar} className="space-y-2 border-t border-stone-300 p-3">
          {erro && <p role="alert" className="text-sm text-red-900">{erro}</p>}
          <div className="flex gap-2">
            <input aria-label="Rolagem, por exemplo 1d10+5" placeholder="Ex.: 1d10+5" autoComplete="off" autoCapitalize="none" spellCheck={false}
              className="min-w-0 flex-1 border border-stone-400 bg-transparent px-2 py-1.5" value={texto} onChange={(e) => setTexto(e.target.value)} />
            <button className={botaoPrincipal}>Rolar</button>
          </div>
          <p className="text-xs text-stone-600">Exemplos: 1d10, 2d6+3, 1d20-1, 1d8+1d4+2</p>
        </form>
      </aside>
    </div>
  )
}