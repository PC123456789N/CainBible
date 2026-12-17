import { Area, line, Section, Sub, type PageProps } from '../../components/controls'

const BACKGROUNDS = [['aliados', 'Aliados'], ['mentor', 'Mentor'], ['contatos', 'Contatos'], ['recursos', 'Recursos'], ['fama', 'Fama'], ['lacaios', 'Lacaios'], ['rebanho', 'Rebanho'], ['status', 'Status'], ['influencia', 'Influência'], ['outro', 'Outro']] as const
const ASSETS = [['equipado', 'Equipamento (equipado)'], ['adquirido', 'Equipamento (adquirido)'], ['camposDeCaca', 'Campos de caça'], ['veiculos', 'Veículos']] as const

export function AssetsPage({ f, set }: PageProps) {
  return (
    <div className="space-y-6">
      <Section title="Antecedentes">
        <div className="grid gap-4 md:grid-cols-2">
          {BACKGROUNDS.map(([k, label]) => (
            <div key={k}>
              <Sub>{label}</Sub>
              {k === 'outro' && <input className={line} placeholder="Nome do outro antecedente" value={f.outroNome ?? ''} onChange={(e) => set((d) => { d.outroNome = e.target.value })} />}
              <Area label={label} value={f.antecedentesExpandidos[k]} onChange={(v) => set((d) => { d.antecedentesExpandidos[k] = v })} />
            </div>
          ))}
        </div>
      </Section>
      <Section title="Posses">
        <div className="grid gap-4 md:grid-cols-2">
          {ASSETS.map(([k, label]) => (
            <div key={k}><Sub>{label}</Sub><Area label={label} rows={5} value={f.posses[k]} onChange={(v) => set((d) => { d.posses[k] = v })} /></div>
          ))}
        </div>
      </Section>
      <Section title="Refúgios">
        <div className="grid gap-4 md:grid-cols-3">
          <div><Sub>Localização</Sub><Area label="Localização" rows={4} value={f.refugio.localizacao} onChange={(v) => set((d) => { d.refugio.localizacao = v })} /></div>
          <div className="md:col-span-2"><Sub>Descrição</Sub><Area label="Descrição do refúgio" rows={4} value={f.refugio.descricao} onChange={(v) => set((d) => { d.refugio.descricao = v })} /></div>
        </div>
      </Section>
    </div>
  )
}