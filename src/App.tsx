import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth'
import { useEffect, useState } from 'react'
import { DiceRoller } from './screens/DiceRoller'
import { botao, botaoPrincipal } from './components/ui'
import { auth, googleProvider } from './firebase/firebase'
import { CharSheet } from './screens/CharSheet'
import { Lobby } from './screens/Lobby'
import { TableView } from './screens/TableView'
import { salvarTudo, useFichas } from './store/useFichas'
import { useMesas } from './store/useTables'
import { MembersPanel } from './screens/MembersPanel'

const KEY = 'ficha-aberta'
const MESA_KEY = 'mesa-aberta'

export default function App() {
  const [user, setUser] = useState<User | null | undefined>(undefined)
  const [openId, setOpenId] = useState(() => localStorage.getItem(KEY) ?? '')
  const [mesaId, setMesaId] = useState(() => localStorage.getItem(MESA_KEY) ?? '')
  const pronto = useFichas((s) => s.pronto)
  const exists = useFichas((s) => openId in s.fichas)
  const fichaAberta = useFichas((s) => s.fichas[openId])
  const metaAberta = useFichas((s) => s.meta[openId])
  const mesaExiste = useMesas((s) => mesaId in s.mesas)

  // onde a rolagem vai parar: na mesa da ficha aberta, na mesa aberta, ou só na tela do usuário
  const tableId = exists ? (metaAberta?.tableId ?? null) : mesaExiste ? mesaId : null
  const personagem = exists && metaAberta?.ownerId === user?.uid ? (fichaAberta?.cabecalho.nome ?? '') : ''

  useEffect(() => onAuthStateChanged(auth, (u) => {
    setUser(u)
    useFichas.getState().conectar(u?.uid ?? null)
    useMesas.getState().conectar(u?.uid ?? null)
  }), [])
  useEffect(() => localStorage.setItem(KEY, openId), [openId])
  useEffect(() => localStorage.setItem(MESA_KEY, mesaId), [mesaId])

  async function sair() {
    await salvarTudo()
    await signOut(auth)
    setOpenId('')
    setMesaId('')
  }

  let content
  if (user === undefined || (user && !pronto)) {
    content = <p className="text-center">Carregando…</p>
  } else if (!user) {
    content = (
      <div className="space-y-4 py-16 text-center">
        <h1 className="font-serif text-4xl text-red-900 sm:text-5xl">A Idade das Trevas</h1>
        <button className={botaoPrincipal} onClick={() => signInWithPopup(auth, googleProvider).catch((e: Error) => alert(e.message))}>
          Entrar com Google
        </button>
      </div>
    )
  } else if (exists) {
    content = <CharSheet id={openId} onVoltar={() => setOpenId('')} />
  } else if (mesaExiste) {
    content = <TableView id={mesaId} onVoltar={() => setMesaId('')} onAbrir={setOpenId} />
  } else {
    content = (
      <>
        <div className="mb-4 flex items-center justify-end gap-3 text-sm">
          <span>{user.displayName}</span>
          <button className={botao} onClick={sair}>Sair</button>
        </div>
        <Lobby onAbrir={setOpenId} onAbrirMesa={setMesaId} />
      </>
    )
  }

  return (
    <main className="min-h-screen bg-stone-100 p-4 px-12 text-stone-900 sm:p-8 sm:px-12">
      <div className="mx-auto max-w-5xl">{content}</div>
      {user && pronto && <MembersPanel tableId={tableId} />}
      {user && pronto && <DiceRoller tableId={tableId} personagem={personagem} />}
    </main>
  )
}