-- Ask The Cohort — Phase 1 Schema
-- Tables: questions, votes
-- Trigger: auto-increment vote_count on vote INSERT
-- RLS: public read + insert only (no update/delete from client)

-- ═══════════════════════════════════════════
-- QUESTIONS TABLE
-- ═══════════════════════════════════════════
create table if not exists public.questions (
  id uuid primary key default gen_random_uuid(),
  author_name text not null check (char_length(author_name) > 0),
  title text not null check (char_length(title) <= 150 and char_length(title) > 0),
  body text not null check (char_length(body) <= 2000 and char_length(body) > 0),
  vote_count integer not null default 0,
  created_at timestamptz not null default now()
);

-- ═══════════════════════════════════════════
-- VOTES TABLE
-- ═══════════════════════════════════════════
create table if not exists public.votes (
  id uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.questions(id) on delete cascade,
  voter_name text not null check (char_length(voter_name) > 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_votes_question_id on public.votes(question_id);

-- ═══════════════════════════════════════════
-- TRIGGER: auto-increment vote_count
-- ═══════════════════════════════════════════
create or replace function public.increment_vote_count()
returns trigger as $$
begin
  update public.questions
  set vote_count = vote_count + 1
  where id = NEW.question_id;
  return NEW;
end;
$$ language plpgsql security definer;

create trigger on_vote_inserted
  after insert on public.votes
  for each row
  execute function public.increment_vote_count();

-- ═══════════════════════════════════════════
-- ROW LEVEL SECURITY
-- ═══════════════════════════════════════════

-- Enable RLS
alter table public.questions enable row level security;
alter table public.votes enable row level security;

-- Questions: anyone can read
create policy "Anyone can read questions"
  on public.questions for select
  using (true);

-- Questions: anyone can insert
create policy "Anyone can insert questions"
  on public.questions for insert
  with check (true);

-- Votes: anyone can read
create policy "Anyone can read votes"
  on public.votes for select
  using (true);

-- Votes: anyone can insert
create policy "Anyone can insert votes"
  on public.votes for insert
  with check (true);

-- No UPDATE or DELETE policies = blocked by default with RLS enabled
-- vote_count can ONLY be modified by the trigger (security definer)

-- ═══════════════════════════════════════════
-- ENABLE REALTIME
-- ═══════════════════════════════════════════
alter publication supabase_realtime add table public.questions;
