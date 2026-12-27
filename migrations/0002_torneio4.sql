-- Versão dos dados do torneio de 4 atletas (as partes ficam em state com o prefixo t4_)
CREATE TABLE meta_t4 (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  rev INTEGER NOT NULL
);
INSERT INTO meta_t4 (id, rev) VALUES (1, 0);
