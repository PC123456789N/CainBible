import { z } from 'zod'
import { fichaSchema, type Ficha } from './schema'

const SISTEMA = 'vampiro-idade-das-trevas'
const arquivoSchema = z.object({ sistema: z.literal(SISTEMA), versao: z.literal(1), fichas: z.array(fichaSchema).min(1) })

export const gerarJson = (fichas: Ficha[]) => JSON.stringify({ sistema: SISTEMA, versao: 1, fichas }, null, 2)

export function lerJson(texto: string): Ficha[] {
  let dados: unknown
  try {
    dados = JSON.parse(texto)
  } catch {
    throw new Error('O arquivo não é um JSON válido.')
  }
  const r = arquivoSchema.safeParse(dados)
  if (!r.success) throw new Error('Arquivo de ficha inválido:\n' + z.prettifyError(r.error))
  return r.data.fichas
}

export function exportar(fichas: Ficha[], nome: string) {
  const url = URL.createObjectURL(new Blob([gerarJson(fichas)], { type: 'application/json' }))
  const a = document.createElement('a')
  a.href = url
  a.download = `${nome.replace(/[^\p{L}\p{N}]+/gu, '-')}.json`
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}
