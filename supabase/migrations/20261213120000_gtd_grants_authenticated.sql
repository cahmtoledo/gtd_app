-- Permissões de tabela para o papel authenticated; o RLS continua limitando cada linha ao dono.
grant select, insert, update, delete on
  public.areas, public.contextos, public.capturas, public.projetos, public.acoes,
  public.acao_contextos, public.compromissos, public.template_semanal,
  public.dias_personalizados, public.blocos_dia
to authenticated;

grant select, update on public.profiles to authenticated;
grant select on public.contador_acoes to authenticated;

revoke references, trigger, truncate on
  public.areas, public.contextos, public.capturas, public.projetos, public.acoes,
  public.acao_contextos, public.compromissos, public.template_semanal,
  public.dias_personalizados, public.blocos_dia, public.profiles, public.contador_acoes,
  public.emails_permitidos
from authenticated;
