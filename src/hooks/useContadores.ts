import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { ContadorAcoes } from '../types'

/** Contadores permanentes de ações concluídas (por projeto e ano). */
export function useContadores() {
  const [contadores, setContadores] = useState<ContadorAcoes[]>([])
  const [carregando, setCarregando] = useState(true)
  const [erro, setErro] = useState<string | null>(null)

  useEffect(() => {
    let cancelado = false
    supabase.from('contador_acoes').select('id,projeto_id,ano,total').then(({ data, error }) => {
      if (cancelado) return
      if (error) setErro(error.message)
      else setContadores((data ?? []) as ContadorAcoes[])
      setCarregando(false)
    })
    return () => { cancelado = true }
  }, [])

  return { contadores, carregando, erro }
}
