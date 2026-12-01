-- Dados mínimos do ensaio de restauração.
-- Não faz parte do modelo da barbearia. Remover ao final do ensaio.

create extension if not exists btree_gist;

create table if not exists public.restore_canary (
  id bigint generated always as identity primary key,
  label text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  status text not null default 'confirmed',
  constraint restore_canary_no_overlap
    exclude using gist (tstzrange(starts_at, ends_at, '[)') with &&)
    where (status <> 'cancelled')
);

insert into public.restore_canary (label, starts_at, ends_at)
values (
  'ensaio',
  timestamptz '2026-12-02 15:00:00-03',
  timestamptz '2026-12-02 15:30:00-03'
);
