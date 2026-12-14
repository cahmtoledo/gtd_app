-- Ações: prazo (limite, diferente de agendamento), data de cobrança (delegadas),
-- agendamento por dia sem horário e notas em Markdown. Projetos: notas em Markdown.
alter table public.acoes
  add column prazo date,
  add column cobrar_em date,
  add column dia_agendado date,
  add column notas text;
alter table public.projetos add column notas text;

alter table public.acoes drop constraint acoes_check;
alter table public.acoes add constraint acoes_agendada_ok
  check (status <> 'agendada' or inicio is not null or dia_agendado is not null);
alter table public.acoes add constraint acoes_agendamento_exclusivo
  check (inicio is null or dia_agendado is null);

create index on public.acoes (user_id, dia_agendado) where dia_agendado is not null;

-- A função agenda_outra passou a devolver também 'agendadas_dia' (ações agendadas para o dia, sem horário).
-- Definição completa atualizada: veja a versão aplicada no projeto (create or replace function public.agenda_outra).
