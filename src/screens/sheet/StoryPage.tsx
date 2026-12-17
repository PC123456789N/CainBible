import { Area, Field, Section, Sub, type PageProps } from '../../components/controls'

const FIELDS = [['idade', 'Idade'], ['idadeAparente', 'Idade aparente'], ['nascimento', 'Data de nascimento'], ['morte', 'Morte'], ['cabelo', 'Cabelo'], ['olhos', 'Olhos'], ['raca', 'Raça'], ['nacionalidade', 'Nacionalidade'], ['altura', 'Altura'], ['peso', 'Peso'], ['sexo', 'Sexo']] as const

export function StoryPage({ f, set }: PageProps) {
  function pick(file?: File) {
    if (!file) return
    if (file.size > 500_000) return alert('Escolha uma imagem de até 500 KB.')
    const reader = new FileReader()
    reader.onload = () => set((d) => { d.esboco = String(reader.result) })
    reader.readAsDataURL(file)
  }

  return (
    <div className="space-y-6">
      <Section title="História">
        <Sub>Prelúdio</Sub>
        <Area label="Prelúdio" rows={10} value={f.historia.preludio} onChange={(v) => set((d) => { d.historia.preludio = v })} />
        <Sub>Metas</Sub>
        <Area label="Metas" value={f.historia.metas} onChange={(v) => set((d) => { d.historia.metas = v })} />
      </Section>
      <Section title="Descrição">
        <div className="grid gap-6 md:grid-cols-2">
          <div>{FIELDS.map(([k, label]) => <Field key={k} label={label} value={f.descricao[k]} onChange={(v) => set((d) => { d.descricao[k] = v })} />)}</div>
          <Area label="Descrição física" rows={15} value={f.descricao.aparencia} onChange={(v) => set((d) => { d.descricao.aparencia = v })} />
        </div>
      </Section>
      <Section title="Visuais">
        <div className="grid gap-6 md:grid-cols-2">
          <div><Sub>Círculo de relações</Sub><Area label="Círculo de relações" rows={12} value={f.circuloDeRelacoes} onChange={(v) => set((d) => { d.circuloDeRelacoes = v })} /></div>
          <div className="space-y-2 text-center">
            <Sub>Esboço da personagem</Sub>
            {f.esboco ? <img src={f.esboco} alt="Esboço da personagem" className="mx-auto max-h-80" /> : <p className="text-stone-600">Nenhuma imagem</p>}
            <input type="file" accept="image/*" aria-label="Escolher imagem" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = '' }} />
            {f.esboco && <button type="button" className="underline" onClick={() => set((d) => { d.esboco = '' })}>Remover imagem</button>}
          </div>
        </div>
      </Section>
    </div>
  )
}