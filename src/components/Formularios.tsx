import { useState, type FormEvent, type ReactNode } from 'react'
import { supabase, mensagemErro } from '../lib/supabase'
import { Botao, Campo, Erro, Modal } from './ui'
import { useDados, type AcaoForm, type ProjetoForm } from '../hooks/useDados'
import { deInputLocal, HORA, hojeISO, paraInputLocal } from '../lib/datas'
import { ESTAGIOS, FASES, STATUS_ACAO, type Acao, type Compromisso, type Projeto } from '../types'

function proximaHoraCheia(): string {
  const agora = Date.now()
  return paraInputLocal(Math.ceil(agora / HORA) * HORA)
}

// ---------- Ação ----------

interface FormAcaoProps {
  acao?: Acao
  inicial?: Partial<AcaoForm>
  projetoFixo?: string
  rotuloSalvar?: string
  aoSalvar: (id: string) => void
  aoCancelar: () => void
  extras?: ReactNode
  esconderExcluir?: boolean
}

export function acaoFormVazio(parcial: Partial<AcaoForm> = {}): AcaoForm {
  return {
    titulo: '', projeto_id: null, area_id: null, status: 'livre', delegada_para: '', inicio: '', fim: '',
    tipo_agenda: 'horario', dia: '', prazo: '', cobrar_em: '', notas: '', contextos: [], ...parcial,
  }
}

export function FormAcao({ acao, inicial, projetoFixo, rotuloSalvar = 'Salvar', aoSalvar, aoCancelar, extras, esconderExcluir }: FormAcaoProps) {
  const { areas, contextos, projetos, api, contextosDaAcao } = useDados()
  const [f, setF] = useState<AcaoForm>(() =>
    acaoFormVazio({
      titulo: acao?.titulo ?? '',
      projeto_id: projetoFixo ?? acao?.projeto_id ?? null,
      area_id: acao?.area_id ?? null,
      status: acao?.status ?? 'livre',
      delegada_para: acao?.delegada_para ?? '',
      inicio: acao?.inicio ? paraInputLocal(Date.parse(acao.inicio)) : '',
      fim: acao?.fim ? paraInputLocal(Date.parse(acao.fim)) : '',
      tipo_agenda: acao?.dia_agendado ? 'dia' : 'horario',
      dia: acao?.dia_agendado ?? '',
      prazo: acao?.prazo ?? '',
      cobrar_em: acao?.cobrar_em ?? '',
      notas: acao?.notas ?? '',
      contextos: acao ? contextosDaAcao(acao.id) : [],
      ...inicial,
    }),
  )
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const set = <K extends keyof AcaoForm>(k: K, v: AcaoForm[K]) => setF((x) => ({ ...x, [k]: v }))

  const projetosAtivos = projetos.filter((p) => p.situacao === 'ativo')
  const projetoSel = projetos.find((p) => p.id === f.projeto_id)
  const areaDoProjeto = projetoSel?.area_id ?? null
  const nomeAreaDoProjeto = areas.find((a) => a.id === areaDoProjeto)?.nome

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro(null)
    try {
      const id = await api.salvarAcao({ ...f, area_id: areaDoProjeto ?? f.area_id }, acao?.id)
      aoSalvar(id)
    } catch (err) {
      setErro(mensagemErro(err))
      setSalvando(false)
    }
  }

  async function excluir() {
    if (!acao || !window.confirm('Excluir esta ação?')) return
    try {
      await api.excluirAcao(acao.id)
      aoCancelar()
    } catch (err) {
      setErro(mensagemErro(err))
    }
  }

  function mudarStatus(status: AcaoForm['status']) {
    setF((x) => ({
      ...x,
      status,
      inicio: status === 'agendada' && x.tipo_agenda === 'horario' && !x.inicio ? proximaHoraCheia() : x.inicio,
      dia: status === 'agendada' && x.tipo_agenda === 'dia' && !x.dia ? hojeISO() : x.dia,
    }))
  }

  function mudarTipoAgenda(tipo: AcaoForm['tipo_agenda']) {
    setF((x) => ({
      ...x,
      tipo_agenda: tipo,
      inicio: tipo === 'horario' && !x.inicio ? proximaHoraCheia() : x.inicio,
      dia: tipo === 'dia' && !x.dia ? (x.inicio ? x.inicio.slice(0, 10) : hojeISO()) : x.dia,
    }))
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo rotulo="O que precisa ficar pronto?" dica="Pode deixar em branco: salvamos como “À definir”.">
        <input className="campo" value={f.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="À definir" autoFocus />
      </Campo>

      <div>
        <span className="rotulo">Contextos</span>
        {contextos.length === 0 ? (
          <p className="text-sm text-suave">Crie contextos em Configurações.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {contextos.map((c) => {
              const ativo = f.contextos.includes(c.id)
              return (
                <button
                  key={c.id}
                  type="button"
                  aria-pressed={ativo}
                  onClick={() => set('contextos', ativo ? f.contextos.filter((x) => x !== c.id) : [...f.contextos, c.id])}
                  className={`inline-flex min-h-10 items-center gap-2 rounded-full border px-3 text-sm font-medium ${ativo ? 'border-transparent text-white' : 'border-linha bg-white text-tinta'}`}
                  style={ativo ? { background: c.cor } : undefined}
                >
                  {!ativo && <span className="h-2.5 w-2.5 rounded-full" style={{ background: c.cor }} />}
                  {c.nome}
                </button>
              )
            })}
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Status">
          <select className="campo" value={f.status} onChange={(e) => mudarStatus(e.target.value as AcaoForm['status'])}>
            {STATUS_ACAO.map((s) => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}
          </select>
        </Campo>
        {areaDoProjeto ? (
          <div>
            <span className="rotulo">Área da vida</span>
            <p className="flex min-h-11 items-center rounded-xl border border-linha bg-white/60 px-3 text-suave">
              {nomeAreaDoProjeto ?? 'Do projeto'} <span className="ml-2 text-xs">(do projeto)</span>
            </p>
          </div>
        ) : (
          <Campo rotulo="Área da vida">
            <select className="campo" value={f.area_id ?? ''} onChange={(e) => set('area_id', e.target.value || null)}>
              <option value="">Sem área</option>
              {areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
            </select>
          </Campo>
        )}
      </div>

      {f.status === 'delegada' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Delegada para">
            <input className="campo" value={f.delegada_para} onChange={(e) => set('delegada_para', e.target.value)} placeholder="Quem vai fazer?" />
          </Campo>
          <Campo rotulo="Cobrar em" dica="Avisamos ao abrir o app nessa data.">
            <input type="date" className="campo" value={f.cobrar_em} onChange={(e) => set('cobrar_em', e.target.value)} />
          </Campo>
        </div>
      )}

      {f.status === 'agendada' && (
        <div className="space-y-3 rounded-2xl bg-petroleo-50 p-3">
          <div className="inline-flex rounded-xl bg-white p-1" role="group" aria-label="Tipo de agendamento">
            {([['horario', 'Com horário'], ['dia', 'Dia todo (sem horário)']] as const).map(([valor, rotulo]) => (
              <button
                key={valor}
                type="button"
                aria-pressed={f.tipo_agenda === valor}
                onClick={() => mudarTipoAgenda(valor)}
                className={`min-h-10 rounded-lg px-3 text-sm font-semibold ${f.tipo_agenda === valor ? 'bg-petroleo-600 text-white' : 'text-suave'}`}
              >
                {rotulo}
              </button>
            ))}
          </div>
          {f.tipo_agenda === 'horario' ? (
            <div className="grid gap-4 sm:grid-cols-2">
              <Campo rotulo="Começa em">
                <input type="datetime-local" className="campo" value={f.inicio} onChange={(e) => set('inicio', e.target.value)} required />
              </Campo>
              <Campo rotulo="Termina em" dica="Se vazio, dura 1 hora.">
                <input type="datetime-local" className="campo" value={f.fim} onChange={(e) => set('fim', e.target.value)} />
              </Campo>
            </div>
          ) : (
            <Campo rotulo="Dia" dica="Aparece no dia, sem ocupar um horário nem recortar seus blocos de contexto.">
              <input type="date" className="campo" value={f.dia} onChange={(e) => set('dia', e.target.value)} required />
            </Campo>
          )}
        </div>
      )}

      <Campo rotulo="Prazo" dica="Data limite. É diferente de agendar: não marca dia nem hora para fazer.">
        <input type="date" className="campo" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} />
      </Campo>

      {!projetoFixo && (
        <Campo rotulo="Projeto">
          <select className="campo" value={f.projeto_id ?? ''} onChange={(e) => set('projeto_id', e.target.value || null)}>
            <option value="">Ação avulsa (sem projeto)</option>
            {projetosAtivos.map((p) => <option key={p.id} value={p.id}>{p.titulo}</option>)}
          </select>
        </Campo>
      )}

      <details open={f.notas.trim() !== ''}>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-petroleo-700">Notas (aceita Markdown)</summary>
        <textarea className="campo font-mono text-sm" rows={5} value={f.notas} onChange={(e) => set('notas', e.target.value)} aria-label="Notas" />
      </details>

      {erro && <Erro texto={erro} />}

      <div className="flex flex-wrap gap-2 pt-1">
        <Botao type="submit" disabled={salvando}>{salvando ? 'Salvando…' : rotuloSalvar}</Botao>
        {extras}
        <Botao variante="fantasma" onClick={aoCancelar}>Cancelar</Botao>
        {acao && !esconderExcluir && (
          <Botao variante="perigo" onClick={excluir} className="ml-auto">Excluir</Botao>
        )}
      </div>
    </form>
  )
}

export function ModalAcao({ aberto, aoFechar, acao, inicial, projetoFixo, aoSalvar }: {
  aberto: boolean; aoFechar: () => void; acao?: Acao; inicial?: Partial<AcaoForm>; projetoFixo?: string; aoSalvar?: (id: string) => void
}) {
  return (
    <Modal titulo={acao ? 'Editar ação' : 'Nova ação'} aberto={aberto} aoFechar={aoFechar}>
      <FormAcao
        acao={acao}
        inicial={inicial}
        projetoFixo={projetoFixo}
        aoSalvar={(id) => { aoSalvar?.(id); aoFechar() }}
        aoCancelar={aoFechar}
      />
    </Modal>
  )
}

// ---------- Projeto ----------

export function ModalProjeto({ aberto, aoFechar, projeto, tituloInicial, notasInicial, situacaoInicial = 'ativo', aoSalvar }: {
  aberto: boolean
  aoFechar: () => void
  projeto?: Projeto
  tituloInicial?: string
  notasInicial?: string
  situacaoInicial?: 'ativo' | 'futuro'
  aoSalvar?: (id: string, situacao: 'ativo' | 'futuro', novo: boolean) => void
}) {
  return (
    <Modal titulo={projeto ? 'Editar projeto' : 'Novo projeto'} aberto={aberto} aoFechar={aoFechar}>
      <FormProjeto projeto={projeto} tituloInicial={tituloInicial} notasInicial={notasInicial} situacaoInicial={situacaoInicial} aoSalvar={aoSalvar} aoFechar={aoFechar} />
    </Modal>
  )
}

function FormProjeto({ projeto, tituloInicial, notasInicial, situacaoInicial, aoSalvar, aoFechar }: {
  projeto?: Projeto
  tituloInicial?: string
  notasInicial?: string
  situacaoInicial: 'ativo' | 'futuro'
  aoSalvar?: (id: string, situacao: 'ativo' | 'futuro', novo: boolean) => void
  aoFechar: () => void
}) {
  const { areas, api } = useDados()
  const [f, setF] = useState<ProjetoForm>({
    titulo: projeto?.titulo ?? tituloInicial ?? '',
    area_id: projeto?.area_id ?? null,
    prazo: projeto?.prazo ?? '',
    situacao: projeto && projeto.situacao !== 'concluido' ? projeto.situacao : situacaoInicial,
    fase: projeto?.fase ?? '',
    estagio: projeto?.estagio ?? '',
    lembrete_em: projeto?.lembrete_em ?? '',
    notas: projeto?.notas ?? notasInicial ?? '',
  })
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)
  const set = <K extends keyof ProjetoForm>(k: K, v: ProjetoForm[K]) => setF((x) => ({ ...x, [k]: v }))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setSalvando(true)
    setErro(null)
    try {
      const id = await api.salvarProjeto(f, projeto?.id)
      aoSalvar?.(id, f.situacao, !projeto)
      aoFechar()
    } catch (err) {
      setErro(mensagemErro(err))
      setSalvando(false)
    }
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo rotulo="Resultado que você quer alcançar">
        <input className="campo" value={f.titulo} onChange={(e) => set('titulo', e.target.value)} placeholder="Ex.: Viagem de julho reservada" required autoFocus />
      </Campo>

      {(!projeto || projeto.situacao !== 'concluido') && (
        <div>
          <span className="rotulo">Tipo</span>
          <div className="inline-flex rounded-xl bg-petroleo-100/60 p-1">
            {(['ativo', 'futuro'] as const).map((s) => (
              <button
                key={s}
                type="button"
                aria-pressed={f.situacao === s}
                onClick={() => set('situacao', s)}
                className={`min-h-10 rounded-lg px-4 text-sm font-semibold ${f.situacao === s ? 'bg-white text-petroleo-700 shadow-sm' : 'text-suave'}`}
              >
                {s === 'ativo' ? 'Ativo agora' : 'Para depois'}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Área da vida">
          <select className="campo" value={f.area_id ?? ''} onChange={(e) => set('area_id', e.target.value || null)}>
            <option value="">Sem área</option>
            {areas.map((a) => <option key={a.id} value={a.id}>{a.nome}</option>)}
          </select>
        </Campo>
        <Campo rotulo="Prazo">
          <input type="date" className="campo" value={f.prazo} onChange={(e) => set('prazo', e.target.value)} />
        </Campo>
      </div>

      {f.situacao === 'ativo' ? (
        <Campo rotulo="Fase" dica="Opcional. Use se o projeto segue esse ciclo.">
          <select className="campo" value={f.fase} onChange={(e) => set('fase', e.target.value as ProjetoForm['fase'])}>
            <option value="">Sem fase</option>
            {FASES.map((x) => <option key={x} value={x}>{x}</option>)}
          </select>
        </Campo>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          <Campo rotulo="Estágio">
            <select className="campo" value={f.estagio || 'Desejável'} onChange={(e) => set('estagio', e.target.value as ProjetoForm['estagio'])}>
              {ESTAGIOS.map((x) => <option key={x} value={x}>{x}</option>)}
            </select>
          </Campo>
          <Campo rotulo="Lembrar de ativar em" dica="Avisamos ao abrir o app nessa data.">
            <input type="date" className="campo" value={f.lembrete_em} onChange={(e) => set('lembrete_em', e.target.value)} />
          </Campo>
        </div>
      )}

      <details open={f.notas.trim() !== ''}>
        <summary className="min-h-11 cursor-pointer py-2 text-sm font-semibold text-petroleo-700">Notas (aceita Markdown)</summary>
        <textarea className="campo font-mono text-sm" rows={5} value={f.notas} onChange={(e) => set('notas', e.target.value)} aria-label="Notas do projeto" />
      </details>

      {erro && <Erro texto={erro} />}
      <div className="flex gap-2">
        <Botao type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar projeto'}</Botao>
        <Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao>
      </div>
    </form>
  )
}

// ---------- Compromisso ----------

export function ModalCompromisso({ aberto, aoFechar, compromisso, tituloInicial, notasInicial, diaInicial, aoSalvar }: {
  aberto: boolean; aoFechar: () => void; compromisso?: Compromisso; tituloInicial?: string; notasInicial?: string; diaInicial?: string; aoSalvar?: () => void
}) {
  return (
    <Modal titulo={compromisso ? 'Editar compromisso' : 'Novo compromisso'} aberto={aberto} aoFechar={aoFechar}>
      <FormCompromisso compromisso={compromisso} tituloInicial={tituloInicial} notasInicial={notasInicial} diaInicial={diaInicial} aoSalvar={aoSalvar} aoFechar={aoFechar} />
    </Modal>
  )
}

function FormCompromisso({ compromisso, tituloInicial, notasInicial, diaInicial, aoSalvar, aoFechar }: {
  compromisso?: Compromisso; tituloInicial?: string; notasInicial?: string; diaInicial?: string; aoSalvar?: () => void; aoFechar: () => void
}) {
  const { invalidarAgenda } = useDados()
  const padraoInicio = diaInicial ? `${diaInicial}T09:00` : proximaHoraCheia()
  const [titulo, setTitulo] = useState(compromisso?.titulo ?? tituloInicial ?? '')
  const [inicio, setInicio] = useState(compromisso ? paraInputLocal(Date.parse(compromisso.inicio)) : padraoInicio)
  const [fim, setFim] = useState(compromisso ? paraInputLocal(Date.parse(compromisso.fim)) : paraInputLocal(deInputLocal(padraoInicio) + HORA))
  const [notas, setNotas] = useState(compromisso?.notas ?? notasInicial ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const [salvando, setSalvando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const i = deInputLocal(inicio)
    const f = deInputLocal(fim)
    if (f <= i) { setErro('O fim precisa ser depois do início.'); return }
    setSalvando(true)
    setErro(null)
    const linha = { titulo: titulo.trim() || 'Compromisso', inicio: new Date(i).toISOString(), fim: new Date(f).toISOString(), notas: notas.trim() || null }
    const { error } = compromisso
      ? await supabase.from('compromissos').update(linha).eq('id', compromisso.id)
      : await supabase.from('compromissos').insert(linha)
    if (error) { setErro(error.message); setSalvando(false); return }
    invalidarAgenda()
    aoSalvar?.()
    aoFechar()
  }

  async function excluir() {
    if (!compromisso || !window.confirm('Excluir este compromisso?')) return
    const { error } = await supabase.from('compromissos').delete().eq('id', compromisso.id)
    if (error) { setErro(error.message); return }
    invalidarAgenda()
    aoFechar()
  }

  return (
    <form onSubmit={enviar} className="space-y-4">
      <Campo rotulo="Título">
        <input className="campo" value={titulo} onChange={(e) => setTitulo(e.target.value)} placeholder="Ex.: Consulta" autoFocus />
      </Campo>
      <div className="grid gap-4 sm:grid-cols-2">
        <Campo rotulo="Começa em"><input type="datetime-local" className="campo" value={inicio} onChange={(e) => setInicio(e.target.value)} required /></Campo>
        <Campo rotulo="Termina em"><input type="datetime-local" className="campo" value={fim} onChange={(e) => setFim(e.target.value)} required /></Campo>
      </div>
      <Campo rotulo="Notas">
        <textarea className="campo" rows={3} value={notas} onChange={(e) => setNotas(e.target.value)} />
      </Campo>
      {erro && <Erro texto={erro} />}
      <div className="flex gap-2">
        <Botao type="submit" disabled={salvando}>{salvando ? 'Salvando…' : 'Salvar compromisso'}</Botao>
        <Botao variante="fantasma" onClick={aoFechar}>Cancelar</Botao>
        {compromisso && <Botao variante="perigo" onClick={excluir} className="ml-auto">Excluir</Botao>}
      </div>
    </form>
  )
}
