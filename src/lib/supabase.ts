import { createClient } from '@supabase/supabase-js'

// A chave "publishable" é pública por design; a proteção real está nas políticas RLS do banco.
const URL = import.meta.env.VITE_SUPABASE_URL ?? 'https://vmurjnfgpwhqownxhmtf.supabase.co'
const CHAVE =
  import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ?? 'sb_publishable_ag8UnB3nSmqP5lTDmW-UfQ_bsUzHsVc'

export const supabase = createClient(URL, CHAVE, {
  auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
})

export function mensagemErro(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message)
  return 'Algo deu errado. Tente de novo.'
}
