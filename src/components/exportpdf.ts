const ESCALA = 2

// fotografa cada página da ficha (já montada fora da tela) e junta as imagens num PDF
export async function gerarPdf(raiz: HTMLElement, nomeArquivo: string) {
  const [{ default: html2canvas }, { jsPDF }] = await Promise.all([import('html2canvas-pro'), import('jspdf')])
  let pdf: InstanceType<typeof jsPDF> | undefined

  for (const pagina of Array.from(raiz.querySelectorAll<HTMLElement>('[data-pagina-pdf]'))) {
    const canvas = await html2canvas(pagina, { scale: ESCALA, useCORS: true, backgroundColor: '#ffffff', windowWidth: 1280, logging: false })
    const w = (canvas.width / ESCALA) * 0.75 // pixels da tela para pontos do PDF
    const h = (canvas.height / ESCALA) * 0.75
    const orientacao = w > h ? 'l' : 'p'
    if (pdf) pdf.addPage([w, h], orientacao)
    else pdf = new jsPDF({ unit: 'pt', format: [w, h], orientation: orientacao, compress: true })
    pdf.addImage(canvas.toDataURL('image/jpeg', 0.92), 'JPEG', 0, 0, w, h)
  }
  pdf?.save(nomeArquivo)
}