import React, { useState } from 'react';
import { Dices } from 'lucide-react';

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

/** Botão pequeno de dado, usado ao lado de campos de texto para sugerir um nome. */
export const DiceInputButton = ({ onClick, title = 'Sugerir nome exemplo' }) => (
  <button type="button" className="btn-dice-input" onClick={onClick} title={title}>
    <Dices size={15} />
  </button>
);
