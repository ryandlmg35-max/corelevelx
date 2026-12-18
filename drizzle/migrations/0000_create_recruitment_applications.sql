-- Portal RH · Fluxo de recrutamento (Inscrição → Avaliação → Aprovação → Admissão)
-- Aplique no SQL Editor do Supabase (ou via `supabase db push`).

create table if not exists public.recruitment_applications (
  token text primary key,
  protocol text not null unique,
  status text not null check (
    status in (
      'inscricao_pendente',
      'avaliacao_liberada',
      'avaliacao_enviada',
      'aprovado',
      'reprovado'
    )
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  data jsonb not null default '{}'::jsonb
);

create index if not exists recruitment_applications_status_idx
  on public.recruitment_applications (status);

create index if not exists recruitment_applications_created_at_idx
  on public.recruitment_applications (created_at desc);

-- A tabela guarda dados pessoais (LGPD). Mantenha o RLS ativo e sem policies públicas:
-- somente o servidor, usando a chave de serviço (service role / secret key), acessa os registros.
alter table public.recruitment_applications enable row level security;

revoke all on table public.recruitment_applications from anon, authenticated;
grant all on table public.recruitment_applications to service_role;