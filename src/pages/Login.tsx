import { useState, type FormEvent } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Abas, Botao, Campo, Icone } from '../components/ui'

type Aba = 'entrar' | 'criar' | 'esqueci'

function traduzir(msg: string): string {
  const m = msg.toLowerCase()
  if (m.includes('invalid login')) return 'E-mail ou senha incorretos.'
  if (m.includes('email not confirmed')) return 'Confirme seu e-mail pelo link que enviamos antes de entrar.'
  if (m.includes('database error saving new user') || m.includes('não permitido')) return 'Este e-mail não está autorizado a criar conta neste app.'
  if (m.includes('already registered')) return 'Este e-mail já tem conta. Use “Entrar” ou “Esqueci a senha”.'
  if (m.includes('at least') && m.includes('characters')) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (m.includes('rate limit')) return 'Muitos e-mails enviados em pouco tempo. Aguarde alguns minutos e tente de novo.'
  return msg
}

export function Login() {
  const [aba, setAba] = useState<Aba>('entrar')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [msg, setMsg] = useState<{ tipo: 'erro' | 'ok'; texto: string } | null>(null)
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setEnviando(true)
    setMsg(null)
    const mail = email.trim().toLowerCase()
    if (aba === 'entrar') {
      const { error } = await supabase.auth.signInWithPassword({ email: mail, password: senha })
      if (error) setMsg({ tipo: 'erro', texto: traduzir(error.message) })
    } else if (aba === 'criar') {
      const { data, error } = await supabase.auth.signUp({ email: mail, password: senha, options: { emailRedirectTo: window.location.origin } })
      if (error) setMsg({ tipo: 'erro', texto: traduzir(error.message) })
      else if (!data.session) setMsg({ tipo: 'ok', texto: 'Enviamos um link de confirmação para o seu e-mail. Abra-o e depois entre aqui.' })
    } else {
      const { error } = await supabase.auth.resetPasswordForEmail(mail, { redirectTo: window.location.origin })
      if (error) setMsg({ tipo: 'erro', texto: traduzir(error.message) })
      else setMsg({ tipo: 'ok', texto: 'Se o e-mail tiver conta, enviamos um link para criar uma nova senha.' })
    }
    setEnviando(false)
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-petroleo-600 text-white"><Icone nome="check" className="h-7 w-7" /></span>
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">GTD</h1>
          <p className="text-sm text-suave">Clareza do que fazer a cada momento.</p>
        </div>
      </div>

      <Abas valor={aba} aoMudar={(a) => { setAba(a); setMsg(null) }} opcoes={[
        { valor: 'entrar', rotulo: 'Entrar' }, { valor: 'criar', rotulo: 'Criar conta' }, { valor: 'esqueci', rotulo: 'Esqueci a senha' },
      ]} />

      <form onSubmit={enviar} className="space-y-4 rounded-2xl border border-linha bg-white p-5">
        <Campo rotulo="E-mail">
          <input className="campo" type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </Campo>
        {aba !== 'esqueci' && (
          <Campo rotulo={aba === 'criar' ? 'Crie uma senha' : 'Senha'} dica={aba === 'criar' ? 'Mínimo de 6 caracteres.' : undefined}>
            <input className="campo" type="password" autoComplete={aba === 'criar' ? 'new-password' : 'current-password'} minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} required />
          </Campo>
        )}
        {msg && <p role={msg.tipo === 'erro' ? 'alert' : 'status'} className={`rounded-xl p-3 text-sm ${msg.tipo === 'erro' ? 'bg-perigo-50 text-perigo-600' : 'bg-petroleo-50 text-petroleo-700'}`}>{msg.texto}</p>}
        <Botao type="submit" disabled={enviando} className="w-full">
          {enviando ? 'Aguarde…' : aba === 'entrar' ? 'Entrar' : aba === 'criar' ? 'Criar conta' : 'Enviar link'}
        </Botao>
      </form>
    </div>
  )
}

export function NovaSenha() {
  const { concluirRecuperacao } = useAuth()
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const { error } = await supabase.auth.updateUser({ password: senha })
    if (error) setErro(traduzir(error.message))
    else concluirRecuperacao()
  }

  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-10">
      <h1 className="mb-4 text-2xl font-extrabold tracking-tight">Escolha uma nova senha</h1>
      <form onSubmit={enviar} className="space-y-4 rounded-2xl border border-linha bg-white p-5">
        <Campo rotulo="Nova senha" dica="Mínimo de 6 caracteres.">
          <input className="campo" type="password" autoComplete="new-password" minLength={6} value={senha} onChange={(e) => setSenha(e.target.value)} required autoFocus />
        </Campo>
        {erro && <p role="alert" className="rounded-xl bg-perigo-50 p-3 text-sm text-perigo-600">{erro}</p>}
        <Botao type="submit" className="w-full">Salvar nova senha</Botao>
      </form>
    </div>
  )
}
