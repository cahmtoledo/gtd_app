import { Navigate, Route, Routes } from 'react-router-dom'
import { useAuth } from './hooks/useAuth'
import { DadosProvider } from './hooks/useDados'
import Layout from './components/Layout'
import { Carregando } from './components/ui'
import { Login, NovaSenha } from './pages/Login'
import Captura from './pages/Captura'
import Acoes from './pages/Acoes'
import Projetos from './pages/Projetos'
import ProjetoDetalhe from './pages/ProjetoDetalhe'
import Calendario from './pages/Calendario'
import Historico from './pages/Historico'
import Relatorio from './pages/Relatorio'
import Configuracoes from './pages/Configuracoes'

function Protegido() {
  const { session, carregando, recuperandoSenha } = useAuth()
  if (carregando) return <Carregando />
  if (recuperandoSenha) return <NovaSenha />
  if (!session) return <Login />
  return (
    <DadosProvider key={session.user.id} userId={session.user.id}>
      <Layout />
    </DadosProvider>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Protegido />}>
        <Route index element={<Captura />} />
        <Route path="acoes" element={<Acoes />} />
        <Route path="projetos" element={<Projetos />} />
        <Route path="projetos/:id" element={<ProjetoDetalhe />} />
        <Route path="calendario" element={<Calendario />} />
        <Route path="historico" element={<Historico />} />
        <Route path="historico/relatorio" element={<Relatorio />} />
        <Route path="config" element={<Configuracoes />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  )
}
