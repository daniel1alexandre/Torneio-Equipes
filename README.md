# DB Eventos — Gerenciador de Torneio de Equipes (Beach Tennis & Padel)

Aplicativo web para organizar torneios **inter-equipes** em dois formatos: **6 atletas** (duplas por categoria, grupos + mata-mata) e **4 atletas** (2 homens + 2 mulheres, eliminatória simples com 5 disputas por confronto). Visual alinhado à identidade da **Copa das Federações**.

---

## 🚀 Como Executar

Requer Node.js 20+.

```bash
npm install
npm run dev       # servidor de desenvolvimento (http://localhost:5173)
npm run build     # build de produção em dist/
npm run lint      # verificação com oxlint
npm run deploy    # build + publicação manual no Cloudflare
```

Os dados ficam salvos no `localStorage` do navegador.

### 🌐 Site publicado

**https://torneio-equipes.torneio-equipes.workers.dev**

O repositório está ligado ao Cloudflare (Workers Builds): **cada push no `main` gera o build e publica o site automaticamente**. A configuração fica em `wrangler.jsonc`.

Para publicar manualmente do seu computador use `npm run deploy` (requer `npx wrangler login` uma vez por computador).

---

## 🎯 Principais Funcionalidades

### 🎾 Torneio 6 Atletas
- **Programação** por quadras e horários (arrastar e soltar).
- **Mapa das Quadras** com placar ao vivo.
- **Chaveamento** (fase de grupos + mata-mata).
- **Classificação** por categoria e pontuação geral das equipes.
- **Equipes** e **Categorias** com inscrição de atletas.
- **Regras & Pontuação** editáveis.

### 🏆 Torneio 4 Atletas (2H + 2M)
- Eliminatória simples com 5 disputas por confronto (Dupla Masc, Dupla Fem, Mista, Simples Masc, Simples Fem).
- Escalação prévia obrigatória pelo capitão/técnico.
- Confrontos & súmulas, quadras ao vivo e classificação geral.

### 🎲 Gerador de Nomes Exemplo
Para testar ou demonstrar o sistema sem digitar dados reais (todos os nomes são fictícios):

| Onde | O que faz |
| --- | --- |
| **Categorias → "Gerar Nomes (todas as categorias)"** | Cria 3 atletas de exemplo por equipe em todas as categorias. |
| **Categorias → "Gerar nomes"** (em cada card) | Cria os 3 atletas de cada equipe só naquela categoria. |
| **Equipes → "Gerar Nomes (todas as equipes)"** | Igual ao anterior, a partir da tela de equipes. |
| **Equipes → "Gerar nomes exemplo desta equipe"** | Cria os 3 atletas de uma equipe em todas as categorias. |
| **🎲 ao lado dos campos** | Sugere um nome de equipe completo (nome, cor, ícone, capitão, cidade) ou de atleta. |
| **4 Atletas → "Nomes" / "Gerar Nomes (todas as equipes)"** | Gera os 2 homens + 2 mulheres das equipes (pede confirmação antes de substituir nomes existentes). |

Regras do gerador:
- Gera **3 atletas por equipe em cada categoria**, respeitando o gênero: **Masculina** → 3 homens, **Feminina** → 3 mulheres, **Mista** → homem, mulher, homem.
- No formato 6 atletas **só completa as vagas que faltam até 3** — atletas já cadastrados contam e não são alterados.
- Evita nomes repetidos dentro do torneio.

---

## 📁 Estrutura do Projeto

```
src/
├── App.jsx                    # Alterna entre Início, Torneio 6 e Torneio 4
├── index.css                  # Design system (paleta Oceano & Sol)
├── components/
│   ├── Navbar.jsx             # Barra de topo + abas de navegação
│   ├── SampleNamesButton.jsx  # Botões do gerador de nomes exemplo
│   ├── TeamLogo.jsx
│   └── tournament6/           # Modais do torneio de 6 atletas
├── context/
│   ├── TournamentContext.jsx  # Estado do torneio 6 atletas
│   └── Tournament4Context.jsx # Estado do torneio 4 atletas
├── data/                      # Dados iniciais de exemplo
├── utils/
│   ├── lineupRules6.js
│   └── sampleNames.js         # Listas e funções do gerador de nomes
└── views/
    ├── HomeSelectionView.jsx
    ├── tournament6/           # Telas do torneio de 6 atletas
    └── tournament4/           # Telas do torneio de 4 atletas
```

---

## 🎨 Identidade Visual
- **Paleta**: turquesa e azul oceânico (`#028090`, `#00A896`, `#091B2C`) + areia, laranja e dourado (`#F4A261`, `#E76F51`, `#FFB703`).
- **Tipografia**: Google Fonts *Plus Jakarta Sans* e *Outfit*.
- **Layout**: barra de topo em degradê oceânico, abas claras com sublinhado turquesa e fundo escuro com marca d'água do logo — o mesmo padrão da Copa das Federações.
