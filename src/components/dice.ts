export interface Dado { lados: number; valor: number }

export interface Rolagem {
  id: string
  uid: string
  nome: string
  personagem: string
  expressao: string
  dados: Dado[]
  fixo: number
  quando: number // milissegundos
  mesa?: string | null // só nas rolagens locais: em que mesa estava quando rolou
  privada?: boolean // só nas locais: rolada dentro de uma mesa, mas só para si
}

const FORMATO = 'Use o formato 1d10, 2d6+3 ou 1d20-1.'

function sortear(lados: number) {
  // sorteio sem viés: descarta os valores que sobrariam na divisão
  const b = new Uint32Array(1)
  const limite = 2 ** 32 - (2 ** 32 % lados)
  do crypto.getRandomValues(b)
  while (b[0] >= limite)
  return (b[0] % lados) + 1
}

export const total = (r: { dados: Dado[]; fixo: number }) => r.dados.reduce((soma, d) => soma + d.valor, 0) + r.fixo

export function rolarExpressao(texto: string): { expressao: string; dados: Dado[]; fixo: number } | { erro: string } {
  const limpo = texto.toLowerCase().replace(/\s+/g, '')
  if (limpo.length > 40 || !/^[+-]?(\d*d\d+|\d+)([+-](\d*d\d+|\d+))*$/.test(limpo)) return { erro: FORMATO }

  const dados: Dado[] = []
  let fixo = 0
  for (const termo of limpo.match(/[+-]?[^+-]+/g)!) {
    const sinal = termo.startsWith('-') ? -1 : 1
    const corpo = termo.replace(/^[+-]/, '')
    const dado = corpo.match(/^(\d*)d(\d+)$/)
    if (!dado) {
      fixo += sinal * Number(corpo)
      continue
    }
    if (sinal < 0) return { erro: 'Só os valores fixos podem ser subtraídos.' }
    const quantidade = dado[1] === '' ? 1 : Number(dado[1])
    const lados = Number(dado[2])
    if (quantidade < 1 || lados < 2 || lados > 1000) return { erro: 'Os dados têm de 2 a 1000 lados, e cada termo precisa de ao menos 1 dado.' }
    if (dados.length + quantidade > 50) return { erro: 'No máximo 50 dados por rolagem.' }
    for (let i = 0; i < quantidade; i++) dados.push({ lados, valor: sortear(lados) })
  }
  if (!dados.length) return { erro: 'Inclua ao menos um dado, como 1d20.' }
  if (Math.abs(fixo) > 9999) return { erro: 'O valor fixo vai até 9999.' }
  return { expressao: limpo, dados, fixo }
}