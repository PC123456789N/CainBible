import { Area, Field, Section, Sub, Table, Traits, type PageProps } from '../../components/controls'

const merit = (title: string, last: string) => [{ key: 'nome', title }, { key: 'tipo', title: 'Tipo' }, { key: 'pontos', title: last, numeric: true }]
const WEAPON = [['nome', 'Arma/ataque'], ['dificuldade', 'Dif.'], ['dano', 'Dano'], ['alcance', 'Alcance'], ['cadencia', 'Cadência'], ['pente', 'Pente'], ['oculta', 'Oculta']].map(([key, title]) => ({ key, title }))

export function CombatPage({ f, set }: PageProps) {
  return (
    <div className="space-y-6">
      <Section title="Méritos e defeitos">
        <div className="grid items-start gap-6 md:grid-cols-2">
          <Table columns={merit('Méritos', 'Custo')} min={7} blank={{ nome: '', tipo: '', pontos: 0 }} items={f.meritos} onChange={(v) => set((d) => { d.meritos = v })} />
          <Table columns={merit('Defeitos', 'Bônus')} min={7} blank={{ nome: '', tipo: '', pontos: 0 }} items={f.defeitos} onChange={(v) => set((d) => { d.defeitos = v })} />
        </div>
      </Section>

      <Section title="Outros traços">
        <Traits className="grid gap-x-6 md:grid-cols-3" label="Traço" min={9} blank={{ nome: '', valor: 0 }} items={f.outrosTracos} onChange={(v) => set((d) => { d.outrosTracos = v })} />
      </Section>

      <div className="grid items-start gap-6 md:grid-cols-2">
        <Section title="Rituais">
          <Table columns={[{ key: 'nome', title: 'Nome' }, { key: 'nivel', title: 'Nível', numeric: true }]} min={7} blank={{ nome: '', nivel: 0 }} items={f.rituais} onChange={(v) => set((d) => { d.rituais = v })} />
        </Section>
        <Section title="Caminhos">
          <Traits label="Caminho" max={5} min={7} blank={{ nome: '', valor: 0 }} items={f.caminhos} onChange={(v) => set((d) => { d.caminhos = v })} />
        </Section>
        <Section title="Experiência">
          <Field label="Total" numeric value={f.experiencia.total || ''} onChange={(v) => set((d) => { d.experiencia.total = Number(v) })} />
          <Field label="Total gasto" numeric value={f.experiencia.gasto || ''} onChange={(v) => set((d) => { d.experiencia.gasto = Number(v) })} />
          <Area label="Gasto em" rows={5} value={f.experiencia.gastoEm} onChange={(v) => set((d) => { d.experiencia.gastoEm = v })} />
        </Section>
        <Section title="Desarranjos">
          <Area label="Desarranjos" rows={8} value={f.desarranjos} onChange={(v) => set((d) => { d.desarranjos = v })} />
        </Section>
      </div>

      <Section title="Combate">
        <Table columns={WEAPON} min={6} items={f.armas} onChange={(v) => set((d) => { d.armas = v })}
          blank={{ nome: '', dificuldade: '', dano: '', alcance: '', cadencia: '', pente: '', oculta: '' }} />
        <Sub>Armadura</Sub>
        {([['tipo', 'Tipo'], ['classificacao', 'Classificação'], ['penalidade', 'Penalidade'], ['descricao', 'Descrição']] as const).map(([k, label]) => (
          <Field key={k} label={label} value={f.armadura[k]} onChange={(v) => set((d) => { d.armadura[k] = v })} />
        ))}
      </Section>
    </div>
  )
}