import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { novaFicha, novoId, type Ficha } from '../ficha/schema'

interface Estado {
  fichas: Record<string, Ficha>
  ativaId: string | null
  criar: () => void
  selecionar: (id: string) => void
  duplicar: (id: string) => void
  excluir: (id: string) => void
  alterar: (id: string, mudar: (rascunho: Ficha) => void) => void
  importar: (novas: Ficha[]) => void
}

export const useFichas = create<Estado>()(
  persist(
    (set, get) => ({
      fichas: {},
      ativaId: null,
      criar: () => get().importar([novaFicha()]),
      selecionar: (id) => set({ ativaId: id }),
      duplicar: (id) => get().importar([get().fichas[id]]),
      excluir: (id) =>
        set((s) => {
          const fichas = { ...s.fichas }
          delete fichas[id]
          return { fichas, ativaId: s.ativaId === id ? (Object.keys(fichas)[0] ?? null) : s.ativaId }
        }),
      alterar: (id, mudar) =>
        set((s) => {
          const ficha = structuredClone(s.fichas[id])
          mudar(ficha)
          ficha.atualizadaEm = new Date().toISOString()
          return { fichas: { ...s.fichas, [id]: ficha } }
        }),
      // id repetido vira cópia: nunca sobrescreve uma ficha existente
      importar: (novas) =>
        set((s) => {
          const fichas = { ...s.fichas }
          let ativaId = s.ativaId
          for (const original of novas) {
            const ficha = structuredClone(original)
            if (fichas[ficha.id]) {
              ficha.id = novoId()
              ficha.cabecalho.nome += ' (cópia)'
            }
            fichas[ficha.id] = ficha
            ativaId = ficha.id
          }
          return { fichas, ativaId }
        }),
    }),
    { name: 'fichas-vampiro', version: 1 },
  ),
)
//test