import { collection, deleteDoc, deleteField, doc, onSnapshot, query, setDoc, updateDoc, where, type DocumentData, type QuerySnapshot, type Unsubscribe } from 'firebase/firestore'
import { create } from 'zustand'
import { fichaSchema, novaFicha, novoId, type Ficha } from '../ficha/schema'
import { db } from '../firebase/firebase'

interface Meta { ownerId: string; tableId: string | null; visivel: boolean }

interface Estado {
  fichas: Record<string, Ficha> // as suas e as que você pode ver nas suas mesas
  meta: Record<string, Meta>
  uid: string | null
  pronto: boolean
  conectar: (uid: string | null) => void
  observarMesas: (mesas: { id: string; mestre: boolean }[]) => void
  vincular: (id: string, tableId: string | null) => Promise<void>
  desvincular: (tableId: string, donoId?: string) => Promise<void>
  definirVisibilidade: (id: string, visivel: boolean) => Promise<void>
  criar: () => string
  duplicar: (id: string) => void
  excluir: (id: string) => void
  alterar: (id: string, mudar: (rascunho: Ficha) => void) => void
  importar: (novas: Ficha[]) => string[]
}

type Obj = Record<string, unknown>
const APAGAR = Symbol('apagar')
const objeto = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v)

const timers = new Map<string, ReturnType<typeof setTimeout>>()
const ultimoEnvio = new Map<string, number>()
const bases = new Map<string, Ficha>() // último estado conhecido do servidor, por ficha
const escutas = new Map<string, Unsubscribe>() // uma por mesa
let cancelar: Unsubscribe | undefined

// lista os campos que mudaram, como [caminho, novoValor]; listas são trocadas por inteiro
function diferencas(antes: unknown, depois: unknown, caminho = ''): [string, unknown][] {
  if (objeto(antes) && objeto(depois)) {
    const sub = (k: string) => (caminho ? `${caminho}.${k}` : k)
    return [
      ...Object.keys(depois).flatMap((k) => diferencas(antes[k], depois[k], sub(k))),
      ...Object.keys(antes).filter((k) => !(k in depois)).map((k): [string, unknown] => [sub(k), APAGAR]),
    ]
  }
  return JSON.stringify(antes) === JSON.stringify(depois) ? [] : [[caminho, depois]]
}

function aplicar(raiz: Obj, caminho: string, valor: unknown) {
  const partes = caminho.split('.')
  const ultima = partes.pop()!
  let alvo = raiz
  for (const p of partes) {
    if (!objeto(alvo[p])) alvo[p] = {}
    alvo = alvo[p] as Obj
  }
  if (valor === APAGAR) delete alvo[ultima]
  else alvo[ultima] = valor
}

const falhou = (e: Error) => alert(`Não foi possível salvar: ${e.message}`)
const gravar = (uid: string, f: Ficha) => setDoc(doc(db, 'Sheets', f.id), { ...f, ownerId: uid, tableId: null, playersCanSee: false }).catch(falhou)

function salvar(id: string) {
  clearTimeout(timers.get(id))
  timers.delete(id)
  ultimoEnvio.set(id, Date.now())
  const { fichas, uid } = useFichas.getState()
  const atual = fichas[id]
  const base = bases.get(id)
  if (!uid || !atual) return Promise.resolve()
  bases.set(id, structuredClone(atual))
  if (!base) return gravar(uid, atual)
  const mudancas = diferencas(base, atual)
  if (!mudancas.length) return Promise.resolve()
  const dados = Object.fromEntries(mudancas.map(([caminho, valor]) => [caminho, valor === APAGAR ? deleteField() : valor]))
  return updateDoc(doc(db, 'Sheets', id), dados).catch(falhou)
}

export const salvarTudo = () => Promise.all([...timers.keys()].map(salvar))

// aplica no estado o que chegou do servidor; propria = veio da consulta das suas fichas
function receber(snap: QuerySnapshot<DocumentData>, propria: boolean) {
  useFichas.setState((s) => {
    const fichas = { ...s.fichas }
    const meta = { ...s.meta }
    snap.docChanges().forEach((c) => {
      const id = c.doc.id
      const dados = c.doc.data()
      if (c.type === 'removed') {
        // numa consulta de mesa, "removida" pode só significar que a ficha saiu da mesa ou ficou oculta
        if (propria || meta[id]?.ownerId !== s.uid) {
          delete fichas[id]
          delete meta[id]
          bases.delete(id)
        }
        return
      }
      const r = fichaSchema.safeParse({ ...dados, id })
      if (!r.success) return console.error('Ficha inválida', id, r.error)
      meta[id] = { ownerId: dados.ownerId, tableId: dados.tableId ?? null, visivel: dados.playersCanSee === true }
      const local = fichas[id]
      const base = bases.get(id)
      if (timers.has(id) && local && base) {
        // há texto digitado ainda não enviado: aplica as suas mudanças por cima do que chegou
        const mescla = structuredClone(r.data) as unknown as Obj
        for (const [caminho, valor] of diferencas(base, local)) aplicar(mescla, caminho, valor)
        fichas[id] = mescla as unknown as Ficha
      } else {
        fichas[id] = r.data
      }
      bases.set(id, structuredClone(r.data))
    })
    return { fichas, meta, pronto: propria ? true : s.pronto }
  })
}

export const useFichas = create<Estado>()((set, get) => ({
  fichas: {},
  meta: {},
  uid: null,
  pronto: false,

  conectar: (uid) => {
    cancelar?.()
    escutas.forEach((cancela) => cancela())
    escutas.clear()
    timers.forEach(clearTimeout)
    timers.clear()
    bases.clear()
    set({ fichas: {}, meta: {}, uid, pronto: false })
    if (!uid) return
    cancelar = onSnapshot(
      query(collection(db, 'Sheets'), where('ownerId', '==', uid)),
      (snap) => receber(snap, true),
      (e) => alert(`Não foi possível carregar as fichas: ${e.message}`),
    )
  },

  observarMesas: (mesas) => {
    const ids = mesas.map((m) => m.id)
    escutas.forEach((cancela, mesa) => {
      if (ids.includes(mesa)) return
      cancela()
      escutas.delete(mesa)
      set((s) => {
        const fichas = { ...s.fichas }
        const meta = { ...s.meta }
        Object.entries(s.meta).forEach(([id, m]) => {
          if (m.tableId === mesa && m.ownerId !== s.uid) {
            delete fichas[id]
            delete meta[id]
            bases.delete(id)
          }
        })
        return { fichas, meta }
      })
    })
    mesas.forEach(({ id, mestre }) => {
      if (escutas.has(id)) return
      const fichasDb = collection(db, 'Sheets')
      // o mestre lê todas as fichas da mesa; os jogadores, só as marcadas como visíveis
      const consulta = mestre
        ? query(fichasDb, where('tableId', '==', id))
        : query(fichasDb, where('tableId', '==', id), where('playersCanSee', '==', true))
      escutas.set(id, onSnapshot(
        consulta,
        (snap) => receber(snap, false),
        (e) => console.warn('Sem acesso às fichas da mesa', id, e.message),
      ))
    })
  },

  // trocar de mesa volta a ficha para "oculta", para ninguém ver sem o dono querer
  vincular: (id, tableId) => updateDoc(doc(db, 'Sheets', id), { tableId, playersCanSee: false }),

  desvincular: async (tableId, donoId) => {
    const alvo = Object.entries(get().meta).filter(([, m]) => m.tableId === tableId && (!donoId || m.ownerId === donoId))
    await Promise.all(alvo.map(([id]) => updateDoc(doc(db, 'Sheets', id), { tableId: null, playersCanSee: false })))
  },

  definirVisibilidade: (id, visivel) => updateDoc(doc(db, 'Sheets', id), { playersCanSee: visivel }),

  criar: () => get().importar([novaFicha()])[0],
  duplicar: (id) => { get().importar([get().fichas[id]]) },

  excluir: (id) => {
    clearTimeout(timers.get(id))
    timers.delete(id)
    bases.delete(id)
    set((s) => {
      const fichas = { ...s.fichas }
      const meta = { ...s.meta }
      delete fichas[id]
      delete meta[id]
      return { fichas, meta }
    })
    deleteDoc(doc(db, 'Sheets', id)).catch(falhou)
  },

  alterar: (id, mudar) => {
    const atual = get().fichas[id]
    if (!atual) return
    const ficha = structuredClone(atual)
    mudar(ficha)
    ficha.atualizadaEm = new Date().toISOString()
    set((s) => ({ fichas: { ...s.fichas, [id]: ficha } }))
    if (!timers.has(id)) {
      const espera = Math.max(0, (ultimoEnvio.get(id) ?? 0) + 300 - Date.now())
      timers.set(id, setTimeout(() => salvar(id), espera))
    }
  },

  importar: (novas) => {
    const uid = get().uid
    if (!uid) return []
    return novas.map((original) => {
      const ficha = structuredClone(original)
      if (get().fichas[ficha.id]) ficha.cabecalho.nome += ' (cópia)'
      ficha.id = novoId() // sempre um id novo: o do arquivo pode pertencer a outra conta
      set((s) => ({
        fichas: { ...s.fichas, [ficha.id]: ficha },
        meta: { ...s.meta, [ficha.id]: { ownerId: uid, tableId: null, visivel: false } },
      }))
      bases.set(ficha.id, structuredClone(ficha))
      gravar(uid, ficha)
      return ficha.id
    })
  },
}))

addEventListener('pagehide', () => { salvarTudo() })
addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') salvarTudo() })