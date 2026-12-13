import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useDados } from '../hooks/useDados'
import { Botao, Carregando, Erro, Titulo, Vazio } from '../components/ui'
import { ModalAcao, ModalCompromisso, ModalProjeto } from '../components/Formularios'
import { mensagemErro } from '../lib/supabase'
import type { Captura as CapturaT } from '../types'

type Triagem = { tipo: 'acao' | 'projeto' | 'compromisso'; captura: CapturaT } | null

export default function Captura() {
  const { capturas, api, setFluxo, carregando } = useDados()
  const [texto, setTexto] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [triagem, setTriagem] = useState<Triagem>(null)
  const [tipoProjeto, setTipoProjeto] = useState<'ativo' | 'futuro'>('ativo')
  const campo = useRef<HTMLInputElement>(null)

  useEffect(() => { campo.current?.focus() }, [])

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const t = texto.trim()
    if (!t) return
    setTexto('')
    try {
      await api.adicionarCaptura(t)
      setErro(null)
    } catch (err) {
      setTexto(t)
      setErro(mensagemErro(err))
    }
    campo.current?.focus()
  }

  const apagarCaptura = async (c: CapturaT) => { await api.removerCaptura(c.id) }
  const fechar = () => setTriagem(null)

  return (
    <>
      <Titulo>Captura</Titulo>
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
              <p className="font-medium leading-snug">{c.texto}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Botao variante="secundario" onClick={() => setTriagem({ tipo: 'acao', captura: c })}>Próxima ação</Botao>
                <Botao variante="secundario" onClick={() => setTriagem({ tipo: 'projeto', captura: c })}>Projeto</Botao>
                <Botao variante="secundario" onClick={() => setTriagem({ tipo: 'compromisso', captura: c })}>Calendário</Botao>
                <Botao variante="fantasma" onClick={() => apagarCaptura(c)} className="ml-auto text-suave">Descartar</Botao>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ModalAcao
        aberto={triagem?.tipo === 'acao'}
        aoFechar={fechar}
        inicial={{ titulo: triagem?.captura.texto ?? '' }}
        aoSalvar={() => triagem && void apagarCaptura(triagem.captura)}
      />
      <ModalProjeto
        aberto={triagem?.tipo === 'projeto'}
        aoFechar={fechar}
        tituloInicial={triagem?.captura.texto}
        situacaoInicial={tipoProjeto}
        aoSalvar={(id, situacao) => {
          if (triagem) void apagarCaptura(triagem.captura)
          setTipoProjeto(situacao)
          if (situacao === 'ativo') setFluxo({ tipo: 'ativacao', projetoId: id })
        }}
      />
      <ModalCompromisso
        aberto={triagem?.tipo === 'compromisso'}
        aoFechar={fechar}
        tituloInicial={triagem?.captura.texto}
        aoSalvar={() => triagem && void apagarCaptura(triagem.captura)}
      />
    </>
  )
}
