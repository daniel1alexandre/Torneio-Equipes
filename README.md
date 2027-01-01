# DB Eventos — Gerenciador de Torneio de Equipes (Beach Tennis, Padel & Futevôlei)

Aplicativo web para organizar torneios **inter-equipes** em três formatos: **6 atletas** (duplas por categoria, grupos + mata-mata) e **4 atletas** (2 homens + 2 mulheres, eliminatória simples com 5 disputas por confronto) e **futevôlei** (6 ou 9 equipes, 2 duplas por categoria). Visual alinhado à identidade da **Copa das Federações**.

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

Os torneios de **6 atletas** e de **futevôlei** ficam no banco online (veja *Acesso online*), com cópia no navegador do administrador. O de **4 atletas** também fica no banco online e é usado só pelo administrador.

### 🌐 Site publicado

**https://torneio-equipes.torneio-equipes.workers.dev**

O repositório está ligado ao Cloudflare (Workers Builds): **cada push no `main` gera o build e publica o site automaticamente**. A configuração fica em `wrangler.jsonc`.

Para publicar manualmente do seu computador use `npm run deploy` (requer `npx wrangler login` uma vez por computador).

### 🔐 Acesso online (administrador e equipes)

| Quem | Como entra | O que pode |
| --- | --- | --- |
| **Administrador** | Senha | Tudo: jogos, placares, escalações, códigos das equipes. |
| **Equipe** | Escolhe a equipe + código de 6 caracteres | Ver os próprios jogos, quadras e classificação, e enviar a própria escalação **quando liberada**. |

- **Códigos:** no menu **Acesso & Escalações**, use **Sortear** (automático) ou **Criar código** (6 a 12 letras e números escolhidos pelo administrador). *Copiar convite* copia o link e o código para enviar ao capitão. Trocar o código derruba quem já tinha entrado.
- **Liberar / Encerrar:** por jogo ou pela categoria inteira. Depois de encerrar, ou quando o jogo começa, a equipe não muda mais nada; o administrador continua podendo. O 3º jogo (1x1) precisa ser liberado de novo.
- A equipe nunca recebe a escalação do adversário. Todas as regras são conferidas no servidor (`worker/index.js`).
- **Tempo real:** todos os aparelhos conectados (administradores e equipes) recebem as mudanças na hora, sem atualizar a página. Se dois mudam coisas diferentes ao mesmo tempo, as duas ficam; se mudam o mesmo campo, vale a última gravada. Funciona com uma conexão permanente (`worker/live.js`, Durable Object) que só avisa a versão nova; se ela cair, o app reconecta e confere a cada poucos segundos.
- Sem internet, o administrador continua trabalhando e as mudanças são enviadas quando a conexão volta.

**Ativar ou trocar a senha do administrador** (mínimo 8 caracteres; a senha é digitada quando o comando pedir e não fica no código):

```bash
npx wrangler@4 secret put ADMIN_PASSWORD --name torneio-equipes
```

Enquanto não houver senha, o app funciona só no navegador, sem login.

**Banco (Cloudflare D1):** as tabelas ficam em `migrations/`. Ao criar uma migração nova: `npx wrangler@4 d1 migrations apply torneio-equipes --remote`.

**Desenvolvimento:** copie `.dev.vars.example` para `.dev.vars`, rode `npm run build` uma vez e deixe `npm run dev:api` aberto junto com o `npm run dev`.

---

## 🎯 Principais Funcionalidades

### 🎾 Torneio 6 Atletas
- **Programação** com as categorias, dias, horários e quadras em que cada uma joga (aba *Configuração de Programação*; sem quadra marcada, usa qualquer uma), gerada sem choque de quadra ou de atleta. Em *Jogos em Mini Cards*, todos os jogos aparecem por horário e quadra: arraste (ou toque no jogo e no destino) para mover ou trocar. Conflitos ficam em vermelho e a última mudança pode ser desfeita. O torneio de 4 atletas usa o mesmo quadro, com um card por confronto.
- **Impressão da ordem dos jogos**: logo DB Eventos, nome do torneio, categoria e jogos em ordem, com espaço para escrever os resultados. Todos os relatórios usam o modelo `src/components/PrintReport.jsx`.
- **Mapa das Quadras** com placar ao vivo.
- **Chaveamento** (fase de grupos + mata-mata).
- **Classificação** por categoria e pontuação geral das equipes, com 10 pontos extras para cada item apresentado: **Uniforme** e **Bandeira** (botões na tabela *Geral de Equipes*).
- **Equipes** e **Categorias** com inscrição de atletas.
- **Regras & Pontuação** editáveis.

### 🏆 Torneio 4 Atletas (2H + 2M)
- Eliminatória simples com 5 disputas por confronto (Dupla Masc, Dupla Fem, Mista, Simples Masc, Simples Fem).
- Escalação prévia obrigatória pelo capitão/técnico.
- Confrontos & súmulas, quadras ao vivo e classificação geral.

### 🏐 Futevôlei
- **6 ou 9 equipes** (botões no menu *Equipes*) e 7 categorias prontas: Iniciante Masculino, Feminino e Mista; Estreante Masculina, Feminina e Mista; Kids.
- Cada equipe tem **2 duplas por categoria**. Cada dupla joga separada na tabela e as duas somam pontos para a equipe. Atletas a mais ficam como reservas.
- **Duplas fixas:** não há escalação. Os jogos usam a dupla cadastrada em *Equipes*; para trocar um atleta, mude a dupla dele lá. Jogos encerrados guardam quem jogou.
- Jogo em **set único de 18 pontos**, com 2 de vantagem.
- **Formato do sorteio** (menu *Chaveamento*): grupos de 3 duplas com quartas de final, ou grupos de 6 duplas com semifinais. Duplas da mesma equipe não caem no mesmo grupo.
- Usa as mesmas telas do torneio de 6 atletas; o que muda está em `src/data/sports.js` e `src/utils/futevolei.js`.

### 📋 Torneio Padrão (exemplo)
Ao abrir o sistema pela primeira vez, o torneio de 6 atletas já vem preenchido:
- **12 categorias:** Masculino A, B, C, D · Feminino A, B, C, D · Mista A, B, C, D.
- **6 equipes**, todas inscritas em todas as categorias.
- **Atletas:** 3 por equipe em cada categoria Masculina e Feminina; 1 homem + 1 mulher por equipe em cada Mista (192 nomes fictícios no total).
- Os jogos são criados no menu **Chaveamento → Gerar Grupos**.

**Para iniciar um torneio novo:** em **Categorias** ou **Equipes**, clique em **Limpar Nomes dos Atletas**. Isso apaga todos os atletas e os jogos gerados, mantendo as equipes e as categorias. Depois é só cadastrar os atletas reais (ou usar o gerador abaixo para testar).

### ✏️ Editar atletas por categoria
No menu **Equipes**, clique numa categoria do card da equipe (ex.: `Mista B (2)`) para abrir os atletas daquela categoria. Clique no nome para editar — salva ao apertar **Enter** ou sair do campo (**Esc** desfaz). Se o atleta já estiver em alguma escalação, o nome é atualizado lá também.

### 📋 Escalação obrigatória antes de cada jogo
Cada confronto é uma série melhor de 3 jogos de duplas:
- **Antes do confronto:** as duas equipes escalam as duplas do **1º e do 2º jogo** (botão **Escalar** no Chaveamento). Sem isso o placar fica bloqueado e o confronto não pode ser enviado à quadra.
- **3º jogo (só se 1x1):** a escalação do desempate é feita quando a série empata; o placar do 3º jogo fica bloqueado até lá. O sistema já sugere os atletas que jogaram só uma vez.
- Nas categorias com 2 atletas por equipe (Mista), a mesma dupla joga todos os jogos.
- Cada equipe confirma a própria escalação (**Confirmar escalação**). Nos cards dos jogos o nome da equipe fica **verde com ✓** quando ela já escalou e **amarelo com relógio** enquanto falta.

### 🖼️ Logo da equipe
Clique na logo do card da equipe (ou em **Editar**) para trocar a imagem ou o emoji. Fotos de qualquer tamanho são reduzidas automaticamente para caber no navegador.

### 🎲 Gerador de Nomes Exemplo
Para testar ou demonstrar o sistema sem digitar dados reais (todos os nomes são fictícios):

| Onde | O que faz |
| --- | --- |
| **Categorias → "Gerar Nomes (todas as categorias)"** | Cria os atletas de exemplo de cada equipe em todas as categorias. |
| **Categorias → "Gerar nomes"** (em cada card) | Cria os atletas de cada equipe só naquela categoria. |
| **Equipes → "Gerar Nomes (todas as equipes)"** | Igual ao anterior, a partir da tela de equipes. |
| **Equipes → "Gerar nomes exemplo desta equipe"** | Cria os atletas de uma equipe em todas as categorias. |
| **🎲 ao lado dos campos** | Sugere um nome de equipe completo (nome, cor, ícone, capitão, cidade) ou de atleta. |
| **4 Atletas → "Nomes" / "Gerar Nomes (todas as equipes)"** | Gera os 2 homens + 2 mulheres das equipes (pede confirmação antes de substituir nomes existentes). |

Regras do gerador:
- Por equipe, respeitando o gênero da categoria: **Masculina** → 3 homens, **Feminina** → 3 mulheres, **Mista** → 1 homem + 1 mulher.
- No formato 6 atletas **só completa as vagas que faltam** — atletas já cadastrados contam e não são alterados.
- **Limpar Nomes dos Atletas** (Categorias / Equipes) apaga todos os atletas e jogos, mantendo equipes e categorias — pede confirmação.
- Evita nomes repetidos dentro do torneio.

---

## 📁 Estrutura do Projeto

```
worker/index.js                # API: login, permissões e gravação no banco
migrations/                    # Tabelas do banco D1
src/
├── online/                    # Login e sincronização com o servidor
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
