import { useState } from 'react'
import { Dots, Field, line, Section, Sub, Traits, Area, type PageProps } from '../../components/controls'
import { ATRIBUTOS, HABILIDADES, NIVEIS_VIDA, VIRTUDES } from '../../ficha/catalogo'

const NAMES: Record<string, string> = {
  nome: 'Nome', jogador: 'Jogador', cronica: 'Crônica', natureza: 'Natureza', comportamento: 'Comportamento', conceito: 'Conceito', cla: 'Clã', senhor: 'Senhor',
  fisico: 'Físico', social: 'Social', mental: 'Mental', talentos: 'Talentos', pericias: 'Perícias', conhecimentos: 'Conhecimentos',
  forca: 'Força', destreza: 'Destreza', vigor: 'Vigor', carisma: 'Carisma', manipulacao: 'Manipulação', aparencia: 'Aparência', percepcao: 'Percepção', inteligencia: 'Inteligência', raciocinio: 'Raciocínio',
  prontidao: 'Prontidão', esportes: 'Esportes', presciencia: 'Presciência', luta: 'Luta', empatia: 'Empatia', expressao: 'Expressão', intimidacao: 'Intimidação', lideranca: 'Liderança', prestidigitacao: 'Prestidigitação', subterfugio: 'Subterfúgio',
  empatiaComAnimais: 'Empatia c/ animais', arquearia: 'Arquearia', comercio: 'Comércio', oficio: 'Ofício', etiqueta: 'Etiqueta', armasBrancas: 'Armas brancas', performance: 'Performance', montaria: 'Montaria', furtividade: 'Furtividade', sobrevivencia: 'Sobrevivência',
  academicos: 'Acadêmicos', criptografia: 'Criptografia', sabedoriaPopular: 'Sabedoria popular', investigacao: 'Investigação', direito: 'Direito', medicina: 'Medicina', ocultismo: 'Ocultismo', politica: 'Política', administracao: 'Administração', teologia: 'Teologia',
  consciencia: 'Consciência/Convicção', autocontrole: 'Autocontrole/Instinto', coragem: 'Coragem',
}
const MARKS = { '': '', contundente: '/', letal: 'X', agravado: '*' } as const
const NEXT = { '': 'contundente', contundente: 'letal', letal: 'agravado', agravado: '' } as const
const PENALTY = ['', '−1', '−1', '−2', '−2', '−5', '']

function Ability({ k, f, set }: PageProps & { k: keyof PageProps['f']['habilidades'] }) {
  const [open, setOpen] = useState(false)
  const spec = f.especializacoes?.[k] ?? ''
  return (
    <div>
      <div className="flex min-h-10 items-center gap-2 border-b border-stone-900">
        <span className="flex-1">{NAMES[k]}</span>
        <Dots label={NAMES[k]} value={f.habilidades[k]} onChange={(v) => set((d) => { d.habilidades[k] = v })} />
        <button type="button" aria-label={`Especializações de ${NAMES[k]}`} aria-expanded={open || !!spec}
          className={`size-7 border border-stone-900 ${spec ? 'bg-stone-900 text-amber-50' : ''}`} onClick={() => setOpen(!open)}>▾</button>
      </div>
      {(open || spec) && (
        <input className={line} placeholder="Especializações" value={spec}
          onChange={(e) => set((d) => { d.especializacoes = { ...d.especializacoes, [k]: e.target.value } })} />
      )}
    </div>
  )
}

export function MainPage({ f, set }: PageProps) {
  const header = (k: keyof typeof f.cabecalho) => (
    <Field label={NAMES[k]} value={f.cabecalho[k]} onChange={(v) => set((d) => { d.cabecalho[k] = v })} />
  )
  return (
    <div className="space-y-6">
      <div className="grid gap-x-6 gap-y-1 md:grid-cols-3">
        <div>{header('nome')}{header('jogador')}{header('cronica')}</div>
        <div>{header('natureza')}{header('comportamento')}{header('conceito')}</div>
        <div>
          {header('cla')}
          <label className="flex items-end gap-2">Geração:
            <select className={line} value={f.geracao} onChange={(e) => set((d) => { d.geracao = Number(e.target.value) })}>
              {[4, 5, 6, 7, 8, 9, 10, 11, 12, 13].map((n) => <option key={n}>{n}</option>)}
            </select>
          </label>
          {header('senhor')}
        </div>
      </div>

      <Section title="Atributos">
        <div className="grid gap-6 md:grid-cols-3">
          {(['fisico', 'social', 'mental'] as const).map((g) => (
            <div key={g}><Sub>{NAMES[g]}</Sub>
              {ATRIBUTOS[g].map((k) => (
                <div key={k} className="flex min-h-10 items-center justify-between border-b border-stone-900">
                  {NAMES[k]}<Dots label={NAMES[k]} value={f.atributos[k]} onChange={(v) => set((d) => { d.atributos[k] = v })} />
                </div>
              ))}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Habilidades">
        <div className="grid items-start gap-6 md:grid-cols-3">
          {(['talentos', 'pericias', 'conhecimentos'] as const).map((g) => (
            <div key={g}><Sub>{NAMES[g]}</Sub>
              {HABILIDADES[g].map((k) => <Ability key={k} k={k} f={f} set={set} />)}
              <Traits label={NAMES[g]} min={1} blank={{ nome: '', valor: 0, grupo: g }}
                items={f.habilidadesExtras.filter((h) => h.grupo === g)}
                onChange={(mine) => set((d) => { d.habilidadesExtras = [...d.habilidadesExtras.filter((h) => h.grupo !== g), ...mine] })} />
            </div>
          ))}
        </div>
      </Section>

      <Section title="Vantagens">
        <div className="grid items-start gap-6 md:grid-cols-3">
          <div><Sub>Disciplinas</Sub><Traits label="Disciplina" min={5} blank={{ nome: '', valor: 0 }} items={f.disciplinas} onChange={(v) => set((d) => { d.disciplinas = v })} /></div>
          <div><Sub>Antecedentes</Sub><Traits label="Antecedente" min={5} blank={{ nome: '', valor: 0 }} items={f.antecedentes} onChange={(v) => set((d) => { d.antecedentes = v })} /></div>
          <div><Sub>Virtudes</Sub>
            {VIRTUDES.map((k) => (
              <div key={k} className="flex min-h-10 items-center justify-between gap-2 border-b border-stone-900">
                {NAMES[k]}<Dots label={NAMES[k]} max={5} value={f.virtudes[k]} onChange={(v) => set((d) => { d.virtudes[k] = v })} />
              </div>
            ))}
          </div>
        </div>
      </Section>

      <div className="grid items-start gap-6 md:grid-cols-3">
        <Section title="Traços" className="order-3 md:order-1">
          <Area label="Outros traços" rows={11} value={f.anotacoesTracos} onChange={(v) => set((d) => { d.anotacoesTracos = v })} />
        </Section>

        <div className="order-2 space-y-3">
          <Section title="Caminho">
            <Field label="Nome" value={f.humanidade.caminho} onChange={(v) => set((d) => { d.humanidade.caminho = v })} />
            <Dots label="Caminho" max={10} value={f.humanidade.valor} onChange={(v) => set((d) => { d.humanidade.valor = v })} />
            <Field label="Atitude" value={f.humanidade.atitude} onChange={(v) => set((d) => { d.humanidade.atitude = v })} />
            <Field label="Modificador" numeric value={f.humanidade.modificador || ''} onChange={(v) => set((d) => { d.humanidade.modificador = Number(v) })} />
          </Section>
          <Section title="Vontade">
            <Dots label="Vontade permanente" max={10} value={f.vontade.permanente} onChange={(v) => set((d) => { d.vontade.permanente = v })} />
            <Dots label="Vontade atual" max={10} square value={f.vontade.atual} onChange={(v) => set((d) => { d.vontade.atual = v })} />
          </Section>
          <Section title="Sangue">
            <div className="flex items-center gap-3">
              {[-1, 1].map((n) => (
                <button key={n} type="button" aria-label={n < 0 ? 'Menos 1 sangue' : 'Mais 1 sangue'} className="size-10 bg-red-900 text-xl text-amber-50 disabled:opacity-40"
                  onClick={() => set((d) => { d.sangueAtual = Math.min(50, Math.max(0, d.sangueAtual + n)) })}>{n < 0 ? '−' : '+'}</button>
              ))}
              <b>{f.sangueAtual} / 50</b>
            </div>
            <Dots label="Sangue" max={50} square value={f.sangueAtual} onChange={(v) => set((d) => { d.sangueAtual = v })} />
          </Section>
        </div>

        <div className="order-1 space-y-3 md:order-3">
          <Section title="Vida">
            {NIVEIS_VIDA.map((name, i) => (
              <div key={name} className="flex min-h-10 items-center justify-between gap-2">
                <span>{name} <small className="text-stone-600">{PENALTY[i]}</small></span>
                <button type="button" aria-label={`${name}: ${f.vida[i] || 'sem dano'}`} className="size-8 border border-stone-900 font-semibold"
                  onClick={() => set((d) => { d.vida[i] = NEXT[d.vida[i]] })}>{MARKS[f.vida[i]]}</button>
              </div>
            ))}
          </Section>
          <Section title="Fraquezas">
            <Area label="Fraquezas" value={f.fraquezas} onChange={(v) => set((d) => { d.fraquezas = v })} />
          </Section>
        </div>
      </div>
    </div>
  )
}