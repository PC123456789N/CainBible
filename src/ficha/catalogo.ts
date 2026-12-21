export const ATRIBUTOS = {
  fisico: ['forca', 'destreza', 'vigor'],
  social: ['carisma', 'manipulacao', 'aparencia'],
  mental: ['percepcao', 'inteligencia', 'raciocinio'],
} as const
export const HABILIDADES = {
  talentos: ['prontidao', 'esportes', 'briga', 'esquiva', 'empatia', 'expressao', 'intimidacao', 'crime', 'lideranca', 'labia'],
  pericias: ['empatiaComAnimais', 'arquirismo', 'artesanato', 'etiqueta', 'herborismo', 'armasBrancas', 'musica', 'cavalgar', 'furtividade', 'sobrevivencia'],
  conhecimentos: ['instrucao', 'sabedoriaPopular', 'investigacao', 'direito', 'linguistica', 'medicina', 'ocultismo', 'politica', 'ciencia', 'senescalia'],
} as const
export const VIRTUDES = ['consciencia', 'autocontrole', 'coragem'] as const
export const NIVEIS_VIDA = ['Escoriado', 'Machucado', 'Ferido', 'Ferido Gravemente', 'Espancado', 'Aleijado', 'Incapacitado'] as const

const SANGUE: Record<number, number> = { 4: 50, 5: 40, 6: 30, 7: 20, 8: 15, 9: 14, 10: 13, 11: 12, 12: 11, 13: 10 }
export const sangueMaximo = (geracao: number) => SANGUE[geracao] ?? 10
export const tracoMaximo = (geracao: number) => (geracao >= 8 ? 5 : 13 - geracao)