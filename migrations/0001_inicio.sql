-- Dados do torneio de 6 atletas: uma linha por parte (teams, matches, ...)
CREATE TABLE state (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Versão dos dados: aumenta a cada gravação e evita que um aparelho apague o que outro salvou
CREATE TABLE meta (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  rev INTEGER NOT NULL
);
INSERT INTO meta (id, rev) VALUES (1, 0);

-- Código de acesso de cada equipe
CREATE TABLE team_codes (
  team_id TEXT PRIMARY KEY,
  code TEXT NOT NULL
);

-- Só o hash do token fica guardado; auth_tag invalida a sessão quando a senha ou o código muda
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  team_id TEXT,
  auth_tag TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Tentativas de login, para barrar quem tenta adivinhar
CREATE TABLE attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  expires_at INTEGER NOT NULL
);
