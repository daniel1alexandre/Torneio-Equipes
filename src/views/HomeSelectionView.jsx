import React from 'react';
import { ArrowRight, CheckCircle2, HeartHandshake, Sparkles, Users, Volleyball } from 'lucide-react';

const MODALITIES = [
  {
    mode: 'tournament6',
    tag: 'Formato Clássico',
    title: 'Torneio Equipes • 6 Atletas',
    text: 'Disputa entre equipes nas categorias Masculino, Feminino e Mista (A a D), com confrontos em melhor de 3 jogos.',
    items: ['Grupos e mata-mata por categoria', 'Programação por dia, horário e quadra', 'Escalação das equipes pelo celular', 'Classificação geral e por categoria'],
    action: 'Acessar Torneio 6 Atletas',
    icon: Users,
    color: '#00a896',
    dark: '#028090'
  },
  {
    mode: 'tournament4',
    tag: 'Eliminatória Simples • 5 disputas',
    title: 'Torneio Equipes • 4 Atletas',
    text: '2 homens e 2 mulheres por equipe, em mata-mata com 5 disputas por confronto.',
    items: ['Chaveamento conforme o nº de equipes', 'Dupla masculina, feminina e mista, e simples', 'Escalação antes de cada confronto', 'Programação por ordem e quadra'],
    action: 'Acessar Torneio 4 Atletas',
    icon: HeartHandshake,
    color: '#06b6d4',
    dark: '#0284c7'
  },
  {
    mode: 'futevolei',
    tag: 'Novo • 6 ou 9 equipes',
    title: 'Torneio Equipes • Futevôlei',
    text: '2 duplas por equipe em cada categoria: Iniciante, Estreante e Kids. Cada dupla joga separada e soma pontos para a equipe.',
    items: ['7 categorias já cadastradas', 'Grupos e mata-mata por categoria', 'Set único de 18 pontos', 'Escalação das duplas pelo celular'],
    action: 'Acessar Futevôlei',
    icon: Volleyball,
    color: '#f97316',
    dark: '#c2410c'
  }
];

const ModalityCard = ({ tag, title, text, items, action, icon: Icon, color, dark, onSelect }) => (
  <article className="modality-card" style={{ '--tone': color, '--tone-dark': dark }} onClick={onSelect}>
    <div className="modality-top">
      <span className="modality-tag">{tag}</span>
      <span className="modality-icon">
        <Icon size={22} />
      </span>
    </div>
    <h2>{title}</h2>
    <p>{text}</p>
    <ul>
      {items.map((item) => (
        <li key={item}>
          <CheckCircle2 size={16} />
          <span>{item}</span>
        </li>
      ))}
    </ul>
    <button type="button" className="modality-action">
      <span>{action}</span>
      <ArrowRight size={18} />
    </button>
  </article>
);

export const HomeSelectionView = ({ onSelectMode }) => (
  <div className="home-select">
    <div className="home-hero">
      <span className="home-badge">
        <Sparkles size={16} />
        <span>DB Eventos • Plataforma Oficial de Competições</span>
      </span>
      <h1>Selecione a Modalidade do Torneio</h1>
      <p>Cada torneio tem suas próprias equipes, categorias e jogos. Para trocar de torneio, volte ao Início.</p>
    </div>

    <div className="modality-grid">
      {MODALITIES.map((m) => (
        <ModalityCard key={m.mode} {...m} onSelect={() => onSelectMode(m.mode)} />
      ))}
    </div>

    <div className="home-banner">
      <img src="/db-logo.jpg" alt="DB Eventos" />
      <strong>DB Eventos • Gestão Esportiva Profissional</strong>
      <span>✓ Súmulas Digitais</span>
      <span>✓ Ao Vivo nas Quadras</span>
      <span>✓ Atualização Instantânea</span>
    </div>
  </div>
);
