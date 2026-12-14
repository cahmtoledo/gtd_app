import { estiloPrazo, descreverPrazo } from '../lib/prazo'
import { formatarDataCurta, hojeISO } from '../lib/datas'

/** Chip de prazo: neutro quando longe; vermelho cada vez mais saturado nas últimas 2 semanas; vermelho escuro se venceu. */
export function ChipPrazo({ prazo, rotulo = 'Prazo' }: { prazo: string; rotulo?: string }) {
  const hoje = hojeISO()
  const estilo = estiloPrazo(prazo, hoje)
  return (
    <span
      className="inline-flex items-center rounded-full bg-fundo px-2.5 py-0.5 text-xs font-medium text-suave"
      style={estilo ? { background: estilo.fundo, color: estilo.texto, fontWeight: 600 } : undefined}
    >
      {rotulo} {formatarDataCurta(prazo)}
      {estilo && ` · ${descreverPrazo(prazo, hoje)}`}
    </span>
  )
}
