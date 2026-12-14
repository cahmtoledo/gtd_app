import { blocosDoDia, ocupacoesDoDia, segmentosDoDia, type DadosAgenda, type DiaTodo, type Ocupacao } from '../lib/agenda'
import { fimDoDia, horaDe, inicioDoDia, MIN, hojeISO } from '../lib/datas'
import type { Contexto } from '../types'

interface Props {
  dia: string
  dados: DadosAgenda
  contextos: Contexto[]
  compacta?: boolean
  aoClicarOcupacao?: (o: Ocupacao) => void
}

export function LinhaDoTempo({ dia, dados, contextos, compacta = false, aoClicarOcupacao }: Props) {
  const pxHora = compacta ? 22 : 44
  const pxMin = pxHora / 60
  const ini = inicioDoDia(dia)
  const fim = fimDoDia(dia)
  const segmentos = segmentosDoDia(dia, dados)
  const ocupacoes = ocupacoesDoDia(dia, dados.ocupacoes)
  const agora = Date.now()
  const margem = compacta ? 0 : 44

  const topo = (ms: number) => Math.max(0, (Math.max(ms, ini) - ini) / MIN) * pxMin
  const altura = (a: number, b: number) => ((Math.min(b, fim) - Math.max(a, ini)) / MIN) * pxMin

  return (
    <div className="relative select-none" style={{ height: 24 * pxHora }}>
      {Array.from({ length: 24 }, (_, h) => (
        <div key={h} className="absolute inset-x-0 border-t border-linha" style={{ top: h * pxHora }}>
          {!compacta && <span className="absolute -top-2.5 left-0 w-10 bg-fundo pr-1 text-right text-[11px] text-suave">{String(h).padStart(2, '0')}:00</span>}
        </div>
      ))}

      <div className="absolute inset-y-0 right-0" style={{ left: margem }}>
        {segmentos.map((s, i) => {
          const c = contextos.find((x) => x.id === s.contextoId)
          const h = altura(s.inicio, s.fim)
          return (
            <div
              key={`${s.inicio}-${i}`}
              className="absolute inset-x-0 overflow-hidden rounded-md border-l-4 px-1.5 py-0.5 text-xs font-semibold"
              style={{ top: topo(s.inicio), height: h, background: `${c?.cor ?? '#9aa8b2'}26`, borderColor: c?.cor ?? '#9aa8b2', color: '#14212b' }}
              title={`${c?.nome ?? 'Contexto'} ${horaDe(s.inicio)}–${horaDe(s.fim)}`}
            >
              {h >= (compacta ? 18 : 20) && <span className="block truncate">{compacta ? (c?.nome ?? '').replace('@', '') : `${c?.nome ?? 'Contexto'} · ${horaDe(s.inicio)}–${horaDe(s.fim)}`}</span>}
            </div>
          )
        })}

        {ocupacoes.map((o) => {
          const h = Math.max(altura(o.inicio, o.fim), 14)
          const cor = o.tipo === 'compromisso' ? 'bg-tinta' : 'bg-petroleo-600'
          return (
            <button
              key={`${o.tipo}-${o.id}`}
              type="button"
              disabled={!aoClicarOcupacao}
              onClick={() => aoClicarOcupacao?.(o)}
              className={`absolute inset-x-1 overflow-hidden rounded-md px-1.5 py-0.5 text-left text-xs font-semibold text-white shadow-sm ${cor}`}
              style={{ top: topo(o.inicio), height: h }}
              title={`${o.titulo} ${horaDe(o.inicio)}–${horaDe(o.fim)}`}
            >
              <span className="block truncate">{compacta ? o.titulo : `${o.titulo} · ${horaDe(o.inicio)}–${horaDe(o.fim)}`}</span>
            </button>
          )
        })}

        {dia === hojeISO() && agora >= ini && agora < fim && (
          <div className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-perigo-600" style={{ top: topo(agora) }} aria-hidden="true" />
        )}
      </div>
    </div>
  )
}

/** Ações agendadas para o dia, sem horário: ficam numa faixa acima da linha do tempo. */
export function FaixaDiaTodo({ dia, dados, compacta = false, aoClicar }: { dia: string; dados: DadosAgenda; compacta?: boolean; aoClicar?: (d: DiaTodo) => void }) {
  const itens = dados.diaTodo.filter((d) => d.dia === dia)
  if (itens.length === 0) return <div />
  return (
    <ul className="mb-1.5 space-y-1" style={{ marginLeft: compacta ? 0 : 44 }} aria-label="Ações do dia, sem horário">
      {itens.map((d) => (
        <li key={d.id}>
          <button
            type="button"
            disabled={!aoClicar}
            onClick={() => aoClicar?.(d)}
            className="block w-full truncate rounded-md border border-petroleo-600 bg-petroleo-50 px-1.5 py-1 text-left text-xs font-semibold text-petroleo-700"
            title={`${d.titulo} (dia todo)`}
          >
            {compacta ? d.titulo : `Dia todo · ${d.titulo}`}
          </button>
        </li>
      ))}
    </ul>
  )
}

export { blocosDoDia }
