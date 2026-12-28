import { arrayRemove, arrayUnion, collection, deleteDoc, deleteField, doc, getDocs, limit, onSnapshot, query, setDoc, updateDoc, where, writeBatch, type Unsubscribe } from 'firebase/firestore'
import { create } from 'zustand'
import { auth, db } from '../firebase/firebase'
import { useFichas } from './useFichas'

export interface Mesa {
  id: string
  name: string
  masterIds: string[]
  memberIds: string[]
  memberNames: Record<string, string>
}

interface Estado {
  mesas: Record<string, Mesa>
  conectar: (uid: string | null) => void
  criar: (nome: string) => Promise<string>
  entrar: (codigo: string) => Promise<void>
  sair: (id: string) => Promise<void>
  excluir: (id: string) => Promise<void>
}

const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // sem I, L, O, 0 e 1
const novoCodigo = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), (b) => ALFABETO[b % ALFABETO.length]).join('')
export const formatarCodigo = (c: string) => `${c.slice(0, 5)}-${c.slice(5)}`

// o Firestore não apaga subcoleções sozinho: apagamos o chat da mesa em lotes
async function apagarRolagens(mesaId: string) {
  const rolagens = collection(db, 'Tables', mesaId, 'Rolls')
  for (;;) {
    const snap = await getDocs(query(rolagens, limit(400)))
    if (snap.empty) return
    const lote = writeBatch(db)
    snap.docs.forEach((d) => lote.delete(d.ref))
    await lote.commit()
  }
}

let cancelar: Unsubscribe | undefined

export const useMesas = create<Estado>()((set, get) => ({
  mesas: {},

  conectar: (uid) => {
    cancelar?.()
    set({ mesas: {} })
    if (!uid) return
    cancelar = onSnapshot(
      query(collection(db, 'Tables'), where('memberIds', 'array-contains', uid)),
      (snap) => {
        set((s) => {
          const mesas = { ...s.mesas }
          snap.docChanges().forEach((c) => {
            if (c.type === 'removed') delete mesas[c.doc.id]
            else mesas[c.doc.id] = { ...(c.doc.data() as Omit<Mesa, 'id'>), id: c.doc.id }
          })
          return { mesas }
        })
        // o mestre lê todas as fichas da mesa; os jogadores, só as marcadas como visíveis
        const todas = Object.values(get().mesas)
        useFichas.getState().observarMesas(todas.map((m) => ({ id: m.id, mestre: m.masterIds.includes(uid) })))
      },
      (e) => alert(`Não foi possível carregar as mesas: ${e.message}`),
    )
  },

  criar: async (nome) => {
    const user = auth.currentUser
    if (!user) throw new Error('Entre na sua conta primeiro.')
    const dados = {
      name: nome.trim().slice(0, 60) || 'Nova mesa',
      masterIds: [user.uid],
      memberIds: [user.uid],
      memberNames: { [user.uid]: user.displayName || 'Mestre' },
    }
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      const id = novoCodigo() // se o código já existir, a regra recusa e sorteamos outro
      try {
        await setDoc(doc(db, 'Tables', id), dados)
        return id
      } catch { /* tenta de novo */ }
    }
    throw new Error('Não foi possível criar a mesa. Tente de novo.')
  },

  entrar: async (texto) => {
    const user = auth.currentUser
    const codigo = texto.toUpperCase().replace(/[^A-Z0-9]/g, '')
    if (!user || codigo.length !== 10) throw new Error('O código tem 10 caracteres.')
    if (get().mesas[codigo]) throw new Error('Você já está nesta mesa.')
    try {
      await updateDoc(doc(db, 'Tables', codigo), {
        memberIds: arrayUnion(user.uid),
        [`memberNames.${user.uid}`]: user.displayName || 'Jogador',
      })
    } catch {
      throw new Error('Não foi possível entrar. Confira o código.')
    }
  },

  sair: async (id) => {
    const user = auth.currentUser
    if (!user) return
    await useFichas.getState().desvincular(id, user.uid)
    try {
      await updateDoc(doc(db, 'Tables', id), {
        memberIds: arrayRemove(user.uid),
        [`memberNames.${user.uid}`]: deleteField(),
      })
    } catch {
      throw new Error('Não foi possível sair da mesa.')
    }
  },

  excluir: async (id) => {
    await useFichas.getState().desvincular(id)
    try {
      await apagarRolagens(id) // antes da mesa, porque as regras consultam a mesa para saber quem é o mestre
      await deleteDoc(doc(db, 'Tables', id))
    } catch {
      throw new Error('Não foi possível excluir a mesa.')
    }
  },
}))