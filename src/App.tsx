import { useEffect, useState } from 'react'
import { CharSheet } from './screens/CharSheet'
import { Lobby } from './screens/Lobby'
import { useFichas } from './store/useFichas'

const KEY = 'ficha-aberta'

export default function App() {
  const [openId, setOpenId] = useState(() => localStorage.getItem(KEY) ?? '')
  const exists = useFichas((s) => openId in s.fichas)

  useEffect(() => localStorage.setItem(KEY, openId), [openId])

  return (
    <main className="min-h-screen bg-stone-100 p-4 text-stone-900 sm:p-8">
      <div className="mx-auto max-w-5xl">
        {exists ? <CharSheet id={openId} onVoltar={() => setOpenId('')} /> : <Lobby onAbrir={setOpenId} />}
      </div>
    </main>
  )
}