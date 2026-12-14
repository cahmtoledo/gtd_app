import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react'
import { useDados } from '../hooks/useDados'
import { Abas, Botao, Carregando, Erro, Titulo, Vazio } from '../components/ui'
import { Markdown } from '../components/Markdown'
import { ModalAcao, ModalCompromisso, ModalProjeto } from '../components/Formularios'
import { separarCaptura } from '../lib/captura'
import { mensagemErro } from '../lib/supabase'
import type { Captura as CapturaT } from '../types'

type Triagem = { tipo: 'acao' | 'projeto' | 'compromisso'; captura: CapturaT } | null

export default function Captura() {
  const { capturas, api, setFluxo, carregando } = useDados()
  const [texto, setTexto] = useState('')
  const [longo, setLongo] = useState(false)
  const [aba, setAba] = useState<'escrever' | 'previa'>('escrever')
  const [erro, setErro] = useState<string | null>(null)
  const [triagem, setTriagem] = useState<Triagem>(null)
  const [editando, setEditando] = useState<{ id: string; texto: string } | null>(null)
  const campo = useRef<HTMLInputElement>(null)
  const campoLongo = useRef<HTMLTextAreaElement>(null)

  useEffect(() => { campo.current?.focus() }, [])
  useEffect(() => { if (longo) campoLongo.current?.focus() }, [longo])

  async function salvar(e?: FormEvent) {
    e?.preventDefault()
    const t = texto.trim()
    if (!t) return
    setTexto('')
    try {
      await api.adicionarCaptura(t)
      setErro(null)
      setAba('escrever')
    } catch (err) {
      setTexto(t)
      setErro(mensagemErro(err))
    }
    if (longo) campoLongo.current?.focus()
    else campo.current?.focus()
  }

  function teclaLonga(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); void salvar() }
  }

  async function salvarEdicao() {
    if (!editando || !editando.texto.trim()) return
    try {
      await api.atualizarCaptura(editando.id, editando.texto)
      setEditando(null)
    } catch (err) { setErro(mensagemErro(err)) }
  }

  const apagarCaptura = async (c: CapturaT) => { await api.removerCaptura(c.id) }
  const fechar = () => setTriagem(null)
  const partes = triagem ? separarCaptura(triagem.captura.texto) : { titulo: '', resto: '' }

  return (
    <>
      <Titulo>Captura</Titulo>

      {longo ? (
        <div className="mb-2 rounded-2xl border border-linha bg-white p-3">
          <div className="flex items-center justify-between gap-2">
            <Abas valor={aba} aoMudar={setAba} opcoes={[{ valor: 'escrever', rotulo: 'Escrever' }, { valor: 'previa', rotulo: 'Prévia' }]} />
            <Botao variante="fantasma" onClick={() => { setLongo(false); setAba('escrever') }}>Texto curto</Botao>
          </div>
          {aba === 'escrever' ? (
            <textarea
              ref={campoLongo}
              className="campo min-h-48 font-mono text-sm"
              value={texto}
              onChange={(e) => setTexto(e.target.value)}
              onKeyDown={teclaLonga}
              placeholder={'Escreva à vontade. Aceita Markdown:\n# título\n- lista\n- [ ] tarefa\n**negrito**'}
              aria-label="Captura em texto longo"
            />
          ) : texto.trim() ? (
            <div className="min-h-48 rounded-xl border border-linha p-3"><Markdown texto={texto} /></div>
          ) : (
            <p className="min-h-48 text-sm text-suave">Nada para mostrar ainda.</p>
          )}
          <div className="mt-3 flex items-center gap-3">
            <Botao onClick={() => void salvar()} disabled={!texto.trim()}>Guardar</Botao>
            <span className="text-xs text-suave">Ctrl + Enter também guarda</span>
          </div>
        </div>
      ) : (
        <form onSubmit={salvar} className="mb-2 flex gap-2">
          <input
            ref={campo}
            className="campo !min-h-14 flex-1 !text-lg"
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            placeholder="O que está na sua cabeça?"
            aria-label="Nova captura"
            enterKeyHint="send"
          />
          <Botao type="submit" className="!min-h-14 px-5" disabled={!texto.trim()}>Guardar</Botao>
        </form>
      )}
      {!longo && (
        <Botao variante="fantasma" onClick={() => setLongo(true)}>Escrever texto longo (Markdown)</Botao>
      )}
      {erro && <div className="mb-3"><Erro texto={erro} /></div>}

      <h2 className="mb-3 mt-6 text-sm font-semibold text-suave">
        {capturas.length === 0 ? 'Caixa de entrada' : `Para organizar (${capturas.length})`}
      </h2>
      {carregando ? <Carregando /> : capturas.length === 0 ? (
        <Vazio titulo="Caixa de entrada vazia">Anote qualquer pensamento acima. Organize depois, com calma.</Vazio>
      ) : (
        <ul className="space-y-3">
          {capturas.map((c) => (
            <li key={c.id} className="rounded-2xl border border-linha bg-white p-4">
              {editando?.id === c.id ? (
                <div className="space-y-2">
                  <textarea className="campo min-h-32 font-mono text-sm" value={editando.texto} onChange={(e) => setEditando({ id: c.id, texto: e.target.value })} aria-label="Editar captura" autoFocus />
                  <div className="flex gap-2">
                    <Botao onClick={salvarEdicao} disabled={!editando.texto.trim()}>Salvar</Botao>
                    <Botao variante="fantasma" onClick={() => setEditando(null)}>Cancelar</Botao>
                  </div>
                </div>
              ) : (
                <>
                  <Markdown texto={c.texto} className="font-medium" />
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Botao variante="secundario" onClick={() => setTriagem({ tipo: 'acao', captura: c })}>Próxima ação</Botao>
                    <Botao variante="secundario" onClick={() => setTriagem({ tipo: 'projeto', captura: c })}>Projeto</Botao>
                    <Botao variante="secundario" onClick={() => setTriagem({ tipo: 'compromisso', captura: c })}>Calendário</Botao>
                    <Botao variante="fantasma" onClick={() => setEditando({ id: c.id, texto: c.texto })}>Editar</Botao>
                    <Botao variante="fantasma" onClick={() => apagarCaptura(c)} className="ml-auto text-suave">Descartar</Botao>
                  </div>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <ModalAcao
        aberto={triagem?.tipo === 'acao'}
        aoFechar={fechar}
        inicial={{ titulo: partes.titulo, notas: partes.resto }}
        aoSalvar={() => triagem && void apagarCaptura(triagem.captura)}
      />
      <ModalProjeto
        aberto={triagem?.tipo === 'projeto'}
        aoFechar={fechar}
        tituloInicial={partes.titulo}
        notasInicial={partes.resto}
        aoSalvar={(id, situacao) => {
          if (triagem) void apagarCaptura(triagem.captura)
          if (situacao === 'ativo') setFluxo({ tipo: 'ativacao', projetoId: id })
        }}
      />
      <ModalCompromisso
        aberto={triagem?.tipo === 'compromisso'}
        aoFechar={fechar}
        tituloInicial={partes.titulo}
        notasInicial={partes.resto}
        aoSalvar={() => triagem && void apagarCaptura(triagem.captura)}
      />
    </>
  )
}
