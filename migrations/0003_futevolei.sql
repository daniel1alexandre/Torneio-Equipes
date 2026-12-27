-- Versão dos dados do torneio de futevôlei (as partes ficam em state com o prefixo fv_)
CREATE TABLE meta_fv (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  rev INTEGER NOT NULL
);
INSERT INTO meta_fv (id, rev) VALUES (1, 0);
