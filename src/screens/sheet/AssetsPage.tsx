import { Area, Section, Sub, type PageProps } from '../../components/controls'

const ASSETS = [['equipado', 'Equipamento (equipado)'], ['adquirido', 'Equipamento (adquirido)'], ['camposDeCaca', 'Campos de caça'], ['veiculos', 'Veículos']] as const

export function AssetsPage({ f, set }: PageProps) {
  const backgrounds = f.antecedentes.filter((a) => a.nome.trim())

  return (
    <div className="space-y-6">
      <Section title="Antecedentes">
        {backgrounds.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {backgrounds.map((a) => (
              <div key={a.id}>
                <Sub>{a.nome}</Sub>
                <Area label={`Antecedente ${a.nome}`} value={f.detalhesAntecedentes?.[a.id] ?? ''}
                  onChange={(v) => set((d) => { d.detalhesAntecedentes = { ...d.detalhesAntecedentes, [a.id]: v } })} />
              </div>
            ))}
          </div>
        ) : (
          <p className="text-center text-stone-600">Preencha os antecedentes na aba Ficha para que eles apareçam aqui.</p>
        )}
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