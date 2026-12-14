/** Separa uma captura em Markdown em título (primeira linha com texto) e o restante (vira notas). */
export function separarCaptura(texto: string): { titulo: string; resto: string } {
  const linhas = texto.replace(/\r\n/g, '\n').split('\n')
  const i = linhas.findIndex((l) => l.trim() !== '')
  if (i === -1) return { titulo: '', resto: '' }
  const titulo = linhas[i]
    .replace(/^\s{0,3}(#{1,6}\s+|[-*+]\s+(\[[ xX]\]\s+)?|\d+[.)]\s+|>\s*)/, '')
    .replace(/(\*\*|__|`|~~)/g, '')
    .trim()
  const resto = linhas.slice(i + 1).join('\n').trim()
  return { titulo: titulo || linhas[i].trim(), resto }
}
