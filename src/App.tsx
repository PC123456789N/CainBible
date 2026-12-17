import { useState } from 'react'
import { Lobby } from './screens/Lobby'
import { CharSheet } from './screens/CharSheet'

export default function App() {
  const [aberta, setAberta] = useState<{ id: string; editar: boolean } | null>(null)

  return (
    <main className="min-h-screen bg-stone-100 p-4 text-stone-900 sm:p-8">
      <div className="mx-auto max-w-6xl">
        {aberta ? (
          <CharSheet id={aberta.id} editarAoAbrir={aberta.editar} onVoltar={() => setAberta(null)}/>
        ) : (
          <Lobby onAbrir={(id, editar) => setAberta({ id, editar })} />
        )}
      </div>
    </main>
  )
}