import { z } from 'zod'
import { ATRIBUTOS, HABILIDADES, VIRTUDES } from './catalogo'

export const novoId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8)

const pontos = z.number().int().min(0).max(10)
// aceita os números de fichas antigas e converte para texto
const texto = z.union([z.string(), z.number()]).transform((v) => (v ? String(v) : ''))
const textos = <K extends string>(...chaves: K[]) =>
  z.object(Object.fromEntries(chaves.map((c) => [c, z.string()])) as Record<K, z.ZodString>)
const lista = <S extends z.ZodRawShape>(forma: S) => z.array(z.object({ id: z.string(), ...forma }))
const tracos = lista({ nome: z.string(), valor: pontos })
const meritos = lista({ nome: z.string(), tipo: z.string(), pontos: texto })

const idsAtributos = [...ATRIBUTOS.fisico, ...ATRIBUTOS.social, ...ATRIBUTOS.mental]
const idsHabilidades = [...HABILIDADES.talentos, ...HABILIDADES.pericias, ...HABILIDADES.conhecimentos]

export const fichaSchema = z.object({
  id: z.string().min(1),
  atualizadaEm: z.string(),
  cabecalho: textos('nome', 'jogador', 'cronica', 'natureza', 'comportamento', 'conceito', 'cla', 'senhor'),
  geracao: z.number().int().min(4).max(13),
  atributos: z.record(z.enum(idsAtributos), pontos),
  habilidades: z.record(z.enum(idsHabilidades), pontos),
  habilidadesExtras: lista({ nome: z.string(), valor: pontos, grupo: z.enum(['talentos', 'pericias', 'conhecimentos']) }),
  virtudes: z.record(z.enum(VIRTUDES), pontos),
  disciplinas: tracos,
  antecedentes: tracos,
  caminhos: tracos,
  outrosTracos: tracos,
  anotacoesTracos: z.string(),
  humanidade: z.object({ caminho: z.string(), valor: pontos, atitude: z.string(), modificador: texto }),
  vontade: z.object({ permanente: pontos, atual: pontos }),
  sangueAtual: z.number().int().min(0).max(50),
  vida: z.array(z.enum(['', 'contundente', 'letal', 'agravado'])).length(7),
  fraquezas: z.string(),
  meritos,
  defeitos: meritos,
  rituais: lista({ nome: z.string(), nivel: texto }),
  experiencia: z.object({ total: texto, gasto: texto, gastoEm: z.string() }),
  desarranjos: z.string(),
  armas: lista(textos('nome', 'dificuldade', 'dano', 'alcance', 'cadencia', 'pente', 'oculta').shape),
  armadura: textos('tipo', 'classificacao', 'penalidade', 'descricao'),
  antecedentesExpandidos: textos('aliados', 'mentor', 'contatos', 'recursos', 'fama', 'lacaios', 'rebanho', 'status', 'influencia', 'outro'),
  posses: textos('equipado', 'adquirido', 'camposDeCaca', 'veiculos'),
  refugio: textos('localizacao', 'descricao'),
  historia: textos('preludio', 'metas'),
  descricao: textos('idade', 'idadeAparente', 'nascimento', 'morte', 'cabelo', 'olhos', 'raca', 'nacionalidade', 'altura', 'peso', 'sexo', 'aparencia'),
  circuloDeRelacoes: z.string(),
  especializacoes: z.record(z.string(), z.string()).default({}),
  detalhesAntecedentes: z.record(z.string(), z.string()).default({}),
  outroNome: z.string().default(''),
  esboco: z.string().refine((v) => !v || v.startsWith('data:image/')).default(''),
})
export type Ficha = z.infer<typeof fichaSchema>

const preencher = <K extends string, V>(chaves: readonly K[], v: V) =>
  Object.fromEntries(chaves.map((c) => [c, v])) as Record<K, V>
const vazios = <T extends z.ZodObject>(s: T) => preencher(Object.keys(s.shape), '') as z.infer<T>

export function novaFicha(nome = 'Nova ficha'): Ficha {
  const s = fichaSchema.shape
  return {
    id: novoId(),
    atualizadaEm: new Date().toISOString(),
    cabecalho: { ...vazios(s.cabecalho), nome },
    geracao: 12,
    atributos: preencher(idsAtributos, 1),
    habilidades: preencher(idsHabilidades, 0),
    habilidadesExtras: [],
    virtudes: preencher(VIRTUDES, 1),
    disciplinas: [], antecedentes: [], caminhos: [], outrosTracos: [], anotacoesTracos: '',
    humanidade: { caminho: 'Humanidade', valor: 2, atitude: '', modificador: '' },
    vontade: { permanente: 1, atual: 1 },
    sangueAtual: 0,
    vida: ['', '', '', '', '', '', ''],
    fraquezas: '',
    meritos: [], defeitos: [], rituais: [],
    experiencia: { total: '0', gasto: '0', gastoEm: '' },
    desarranjos: '',
    armas: [],
    armadura: vazios(s.armadura),
    antecedentesExpandidos: vazios(s.antecedentesExpandidos),
    posses: vazios(s.posses),
    refugio: vazios(s.refugio),
    historia: vazios(s.historia),
    descricao: vazios(s.descricao),
    circuloDeRelacoes: '',
    especializacoes: {},
    detalhesAntecedentes: {}, 
    outroNome: '', 
    esboco: '',
  }
}
