import { useState } from 'react'
import { CharSheet } from './screens/CharSheet'
import { Lobby } from './screens/Lobby'

export default function App() {
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <main className="min-h-screen bg-stone-100 p-4 text-stone-900 sm:p-8">
      <div className="mx-auto max-w-5xl">
        {openId ? <CharSheet id={openId} onVoltar={() => setOpenId(null)} /> : <Lobby onAbrir={setOpenId} />}
      </div>
    </main>
  )
}