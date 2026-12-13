import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react'

const CAMINHOS: Record<string, string> = {
  captura: 'M22 12h-6l-2 3h-4l-2-3H2 M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z',
  acoes: 'M22 11.08V12a10 10 0 1 1-5.93-9.14 M22 4 12 14.01l-3-3',
  projetos: 'M2 6a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z',
  calendario: 'M8 2v4 M16 2v4 M3 10h18 M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
  historico: 'M12 6v6l4 2 M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0z',
  config: 'M4 21v-7 M4 10V3 M12 21v-9 M12 8V3 M20 21v-5 M20 12V3 M1 14h6 M9 8h6 M17 16h6',
  mais: 'M12 5v14 M5 12h14',
  lixeira: 'M3 6h18 M8 6V4h8v2 M19 6l-1 14H6L5 6',
  esquerda: 'M15 18l-6-6 6-6',
  direita: 'M9 18l6-6-6-6',
  sair: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4 M16 17l5-5-5-5 M21 12H9',
  editar: 'M12 20h9 M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z',
  check: 'M5 12l5 5L20 7',
  alerta: 'M12 9v4 M12 17h.01 M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 2-3L13.7 3.9a2 2 0 0 0-3.4 0z',
  fechar: 'M18 6 6 18 M6 6l12 12',
  olho: 'M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
}

export function Icone({ nome, className = 'h-5 w-5' }: { nome: keyof typeof CAMINHOS; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d={CAMINHOS[nome]} />
    </svg>
  )
}

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo'
const ESTILOS: Record<Variante, string> = {
  primario: 'bg-petroleo-600 text-white hover:bg-petroleo-700 disabled:bg-petroleo-600/50',
  secundario: 'bg-white text-tinta border border-linha hover:bg-petroleo-50',
  fantasma: 'text-petroleo-700 hover:bg-petroleo-50',
  perigo: 'bg-white text-perigo-600 border border-perigo-600/30 hover:bg-perigo-50',
}

export function Botao({ variante = 'primario', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors disabled:cursor-not-allowed ${ESTILOS[variante]} ${className}`}
    />
  )
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return (
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-suave">
      <span className="h-5 w-5 animate-spin rounded-full border-2 border-petroleo-100 border-t-petroleo-600" />
      {texto}
    </div>
  )
}

export function Erro({ texto, aoTentar }: { texto: string; aoTentar?: () => void }) {
  return (
    <div role="alert" className="rounded-2xl border border-perigo-600/20 bg-perigo-50 p-4 text-perigo-600">
      <p>{texto}</p>
      {aoTentar && <Botao variante="secundario" className="mt-3" onClick={aoTentar}>Tentar de novo</Botao>}
    </div>
  )
}

export function Vazio({ titulo, children }: { titulo: string; children?: ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-linha bg-white/60 px-4 py-8 text-center">
      <p className="font-semibold">{titulo}</p>
      {children && <div className="mt-1 text-sm text-suave">{children}</div>}
    </div>
  )
}

export function Cartao({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-2xl border border-linha bg-cartao p-4 ${className}`}>{children}</div>
}

export function Titulo({ children, acao }: { children: ReactNode; acao?: ReactNode }) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h1 className="text-2xl font-bold tracking-tight">{children}</h1>
      {acao}
    </div>
  )
}

export function Abas<T extends string>({ valor, opcoes, aoMudar }: { valor: T; opcoes: { valor: T; rotulo: string }[]; aoMudar: (v: T) => void }) {
  return (
    <div role="tablist" className="mb-4 inline-flex rounded-xl bg-petroleo-100/60 p-1">
      {opcoes.map((o) => (
        <button
          key={o.valor}
          role="tab"
          type="button"
          aria-selected={valor === o.valor}
          onClick={() => aoMudar(o.valor)}
          className={`min-h-10 rounded-lg px-4 text-sm font-semibold transition-colors ${valor === o.valor ? 'bg-white text-petroleo-700 shadow-sm' : 'text-suave hover:text-tinta'}`}
        >
          {o.rotulo}
        </button>
      ))}
    </div>
  )
}

export function Chip({ children, cor, className = '' }: { children: ReactNode; cor?: string; className?: string }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full bg-fundo px-2.5 py-0.5 text-xs font-medium text-suave ${className}`}>
      {cor && <span className="h-2 w-2 rounded-full" style={{ background: cor }} />}
      {children}
    </span>
  )
}

export function Modal({ titulo, aberto, aoFechar, children }: { titulo: string; aberto: boolean; aoFechar: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])
  return (
    <dialog
      ref={ref}
      onCancel={(e) => { e.preventDefault(); aoFechar() }}
      onClick={(e) => { if (e.target === ref.current) aoFechar() }}
      aria-label={titulo}
      className="m-0 mt-auto max-h-[92dvh] w-full max-w-none overflow-hidden rounded-t-3xl bg-fundo p-0 md:m-auto md:max-w-lg md:rounded-3xl"
    >
      {aberto && (
        <div className="flex max-h-[92dvh] flex-col">
          <div className="flex items-center justify-between gap-3 border-b border-linha px-5 py-3">
            <h2 className="text-lg font-bold">{titulo}</h2>
            <button type="button" onClick={aoFechar} aria-label="Fechar" className="flex h-11 w-11 items-center justify-center rounded-full text-suave hover:bg-white">
              <Icone nome="fechar" />
            </button>
          </div>
          <div className="overflow-y-auto px-5 py-4">{children}</div>
        </div>
      )}
    </dialog>
  )
}

export function Campo({ rotulo, children, dica }: { rotulo: string; children: ReactNode; dica?: string }) {
  return (
    <label className="block">
      <span className="rotulo">{rotulo}</span>
      {children}
      {dica && <span className="mt-1 block text-xs text-suave">{dica}</span>}
    </label>
  )
}
