import { useState } from 'react'
import { supabase } from '../lib/supabase'
import { Botao, Erro, Icone } from './ui'
import { cortarHora } from '../lib/datas'
import type { Contexto } from '../types'

export type TabelaBloco = 'template_semanal' | 'blocos_dia'

interface Bloco { id: string; hora_inicio: string; hora_fim: string; contexto_id: string }

export function LinhaBloco({ tabela, bloco, contextos, aoMudar }: { tabela: TabelaBloco; bloco: Bloco; contextos: Contexto[]; aoMudar: () => void }) {
  const [ini, setIni] = useState(cortarHora(bloco.hora_inicio))
  const [fim, setFim] = useState(cortarHora(bloco.hora_fim))
  const [ctx, setCtx] = useState(bloco.contexto_id)
  const [erro, setErro] = useState<string | null>(null)

  async function salvar(novo: { ini?: string; fim?: string; ctx?: string }) {
    const i = novo.ini ?? ini
    const f = novo.fim ?? fim
    const c = novo.ctx ?? ctx
    if (!i || !f) return
    if (f <= i) { setErro('O fim precisa ser depois do início.'); return }
    if (i === cortarHora(bloco.hora_inicio) && f === cortarHora(bloco.hora_fim) && c === bloco.contexto_id) { setErro(null); return }
    const { error } = await supabase.from(tabela).update({ hora_inicio: i, hora_fim: f, contexto_id: c }).eq('id', bloco.id)
    if (error) setErro(error.message)
    else { setErro(null); aoMudar() }
  }

  async function remover() {
    const { error } = await supabase.from(tabela).delete().eq('id', bloco.id)
    if (error) setErro(error.message)
    else aoMudar()
  }

  return (
    <li className="rounded-xl border border-linha bg-white p-2">
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Contexto" className="campo !w-auto flex-1 !min-w-32" value={ctx} onChange={(e) => { setCtx(e.target.value); void salvar({ ctx: e.target.value }) }}>
          {contextos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <input aria-label="Início" type="time" className="campo !w-auto" value={ini} onChange={(e) => setIni(e.target.value)} onBlur={() => void salvar({})} />
        <span className="text-suave">–</span>
        <input aria-label="Fim" type="time" className="campo !w-auto" value={fim} onChange={(e) => setFim(e.target.value)} onBlur={() => void salvar({})} />
        <button type="button" onClick={remover} aria-label="Remover bloco" className="flex h-11 w-11 items-center justify-center rounded-xl text-perigo-600 hover:bg-perigo-50">
          <Icone nome="lixeira" />
        </button>
      </div>
      {erro && <p role="alert" className="mt-1 text-sm text-perigo-600">{erro}</p>}
    </li>
  )
}

export function AdicionarBloco({ tabela, extra, contextos, aoMudar }: {
  tabela: TabelaBloco; extra: Record<string, string | number>; contextos: Contexto[]; aoMudar: () => void
}) {
  const [ctx, setCtx] = useState(contextos[0]?.id ?? '')
  const [ini, setIni] = useState('09:00')
  const [fim, setFim] = useState('10:00')
  const [erro, setErro] = useState<string | null>(null)

  if (contextos.length === 0) return <p className="text-sm text-suave">Crie um contexto em Ajustes para montar blocos.</p>

  async function adicionar() {
    if (fim <= ini) { setErro('O fim precisa ser depois do início.'); return }
    const { error } = await supabase.from(tabela).insert({ ...extra, hora_inicio: ini, hora_fim: fim, contexto_id: ctx || contextos[0].id })
    if (error) setErro(error.message)
    else { setErro(null); aoMudar() }
  }

  return (
    <div>
      <div className="flex flex-wrap items-center gap-2">
        <select aria-label="Contexto do novo bloco" className="campo !w-auto flex-1 !min-w-32" value={ctx || contextos[0].id} onChange={(e) => setCtx(e.target.value)}>
          {contextos.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
        </select>
        <input aria-label="Início do novo bloco" type="time" className="campo !w-auto" value={ini} onChange={(e) => setIni(e.target.value)} />
        <span className="text-suave">–</span>
        <input aria-label="Fim do novo bloco" type="time" className="campo !w-auto" value={fim} onChange={(e) => setFim(e.target.value)} />
        <Botao variante="secundario" onClick={adicionar}><Icone nome="mais" className="h-4 w-4" />Adicionar</Botao>
      </div>
      {erro && <div className="mt-2"><Erro texto={erro} /></div>}
    </div>
  )
}
