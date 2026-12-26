import React from 'react';
import { createPortal } from 'react-dom';

/**
 * Modelo único dos relatórios impressos (identidade DB Eventos): logo e nome do torneio
 * no topo de todas as páginas, e os jogos em ordem com espaço para anotar os resultados.
 * Só aparece na impressão (ver .print-sheet no index.css).
 *
 * sections: [{ id, title, games: [{ id, when, court, team1, team2, results: ['6 x 3', ...] }] }]
 * resultColumns: títulos das colunas de resultado, ex.: ['1º jogo', '2º jogo', '3º jogo']
 */
export const PrintReport = ({ tournamentName, subtitle = 'Ordem dos Jogos', resultColumns, sections }) =>
  createPortal(
    <div className="print-sheet">
      {/* A tabela externa faz o cabeçalho se repetir em cada página */}
      <table className="print-layout">
        <thead>
          <tr>
            <td>
              <header className="print-header">
                <img src="/db-logo.jpg" alt="DB Eventos" />
                <div>
                  <h1>{tournamentName}</h1>
                  <p>{subtitle}</p>
                </div>
                <strong className="print-brand">DB Eventos</strong>
              </header>
            </td>
          </tr>
        </thead>
        <tbody>
          {sections.length === 0 && (
            <tr>
              <td>Nenhum jogo gerado.</td>
            </tr>
          )}
          {sections.map(({ id, title, games }) => (
            <tr key={id}>
              <td>
                <section>
                  <h2>{title}</h2>
                  <table className="print-games">
                    <thead>
                      <tr>
                        <th className="col-order">Nº</th>
                        <th className="col-when">Horário</th>
                        <th className="col-court">Quadra</th>
                        <th>Confronto</th>
                        {resultColumns.map((label) => (
                          <th key={label} className="col-result">{label}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {games.map((g, i) => (
                        <tr key={g.id}>
                          <td className="col-order">{i + 1}</td>
                          <td>{g.when || '—'}</td>
                          <td>{g.court || '—'}</td>
                          <td>
                            <strong>{g.team1}</strong> x <strong>{g.team2}</strong>
                          </td>
                          {resultColumns.map((label, r) => (
                            <td key={label} className="col-result">{g.results?.[r] || 'x'}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </section>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>,
    document.body
  );
