import React, { useState } from 'react';
import { Dices, Eraser } from 'lucide-react';

/**
 * Botão "Gerar nomes exemplo" (estilo dourado da Copa).
 * `onGenerate` deve retornar a quantidade de nomes criados; o botão mostra o resultado por alguns segundos.
 */
export const SampleNamesButton = ({ onGenerate, label = 'Gerar Nomes Exemplo', small = false, title, disabled, style }) => {
  const [feedback, setFeedback] = useState('');

  const handleClick = (e) => {
    e.stopPropagation();
    const count = onGenerate();
    setFeedback(count > 0 ? `+${count} ${count === 1 ? 'nome' : 'nomes'}` : 'Tudo preenchido');
    setTimeout(() => setFeedback(''), 2500);
  };

  return (
    <button
      type="button"
      className={`btn btn-sample-names ${small ? 'btn-sm' : ''}`}
      onClick={handleClick}
      disabled={disabled}
      style={style}
      title={title || 'Preenche com nomes fictícios apenas as vagas de atletas ainda vazias'}
    >
      <Dices size={small ? 13 : 16} />
      <span>{feedback || label}</span>
    </button>
  );
};

/**
 * Botão "Limpar Nomes dos Atletas": prepara um torneio novo apagando todos os atletas
 * e os jogos gerados (equipes e categorias são mantidas). Pede confirmação antes.
 */
export const ClearNamesButton = ({ onClear, athleteCount }) => (
  <button
    type="button"
    className="btn btn-danger"
    disabled={athleteCount === 0}
    title="Apaga todos os atletas e os jogos gerados para iniciar um torneio novo (mantém equipes e categorias)"
    onClick={() => {
      if (
        window.confirm(
          `Iniciar um torneio novo?\n\nIsso apaga os ${athleteCount} atletas cadastrados e todos os jogos/placares gerados.\nAs equipes e as categorias são mantidas.\n\nEssa ação não pode ser desfeita.`
        )
      ) {
        onClear();
      }
    }}
  >
    <Eraser size={16} />
    <span>Limpar Nomes dos Atletas</span>
  </button>
);

/** Botão pequeno de dado, usado ao lado de campos de texto para sugerir um nome. */
export const DiceInputButton = ({ onClick, title = 'Sugerir nome exemplo' }) => (
  <button type="button" className="btn-dice-input" onClick={onClick} title={title}>
    <Dices size={15} />
  </button>
);
