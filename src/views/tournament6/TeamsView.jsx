import React, { useState } from 'react';
import { useTournament } from '../../context/TournamentContext';
import {
  Shield,
  Plus,
  Users,
  Phone,
  MapPin,
  Trash2,
  Award,
  Layers,
  UserPlus,
  X,
  CheckCircle,
  FolderPlus,
  Edit2,
  Upload,
  Image as ImageIcon
} from 'lucide-react';
import { SampleNamesButton, DiceInputButton, ClearNamesButton } from '../../components/SampleNamesButton';
import { generatePersonName, generateTeamIdentity, categoryAthleteGenders } from '../../utils/sampleNames';
import { PAIRS } from '../../utils/entrants';
import { resizeImageFile } from '../../utils/imageResize';

export const TeamsView = () => {
  const {
    teams,
    athletes,
    categories,
    addTeam,
    updateTeam,
    deleteTeam,
    addAthlete,
    deleteAthlete,
    updateAthlete,
    generalStandings,
    generateSampleAthletes,
    clearAllAthletes,
    sport,
    teamCounts,
    setTeamCount
  } = useTournament();

  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState('');
  const [color, setColor] = useState('#06b6d4');
  const [captain, setCaptain] = useState('');
  const [contact, setContact] = useState('');
  const [city, setCity] = useState('');
  const [logoText, setLogoText] = useState('⚡');
  const [logoUrl, setLogoUrl] = useState('');
  const [selectedInitialCatIds, setSelectedInitialCatIds] = useState([]);

  // Modal para gerenciar categorias e atletas de uma equipe específica
  const [managedTeam, setManagedTeam] = useState(null);
  const [selectedCatInModal, setSelectedCatInModal] = useState('');
  const [newAthName, setNewAthName] = useState('');

  // Modal para editar dados cadastrais de uma equipe
  const [editingTeam, setEditingTeam] = useState(null);
  const [editName, setEditName] = useState('');
  const [editColor, setEditColor] = useState('#06b6d4');
  const [editCaptain, setEditCaptain] = useState('');
  const [editContact, setEditContact] = useState('');
  const [editCity, setEditCity] = useState('');
  const [editLogoText, setEditLogoText] = useState('⚡');
  const [editLogoUrl, setEditLogoUrl] = useState('');

  const handleLogoFileChange = (e, isEdit = false) => {
    const file = e.target.files?.[0];
    e.target.value = ''; // permite escolher a mesma imagem de novo
    if (!file) return;
    // Qualquer tamanho: a imagem é reduzida para caber no armazenamento do navegador
    resizeImageFile(file)
      .then((url) => (isEdit ? setEditLogoUrl(url) : setLogoUrl(url)))
      .catch((err) => alert(err.message));
  };

  const handleOpenEditModal = (team) => {
    setEditingTeam(team);
    setEditName(team.name || '');
    setEditColor(team.color || '#06b6d4');
    setEditCaptain(team.captain || '');
    setEditContact(team.contact || '');
    setEditCity(team.city || '');
    setEditLogoText(team.logoText || '🛡️');
    setEditLogoUrl(team.logoUrl || '');
  };

  const handleSaveEditedTeam = (e) => {
    e.preventDefault();
    if (!editingTeam || !editName.trim()) return;

    updateTeam(editingTeam.id, {
      name: editName.trim(),
      shortName: editName.trim().substring(0, 3).toUpperCase(),
      color: editColor,
      captain: editCaptain.trim(),
      contact: editContact.trim(),
      city: editCity.trim(),
      logoText: editLogoText || '🛡️',
      logoUrl: editLogoUrl || ''
    });

    setEditingTeam(null);
  };

  // Preenche o formulário de nova equipe com uma identidade de exemplo
  const handleSuggestTeam = () => {
    const sample = generateTeamIdentity(teams.map((t) => t.name));
    setName(sample.name);
    setColor(sample.color);
    setCaptain(sample.captain);
    setContact(sample.contact);
    setCity(sample.city);
    setLogoText(sample.logoText);
  };

  // Sugere o nome do próximo atleta conforme o gênero da categoria selecionada
  const handleSuggestAthlete = () => {
    if (!managedTeam) return;
    const cat = categories.find((c) => c.id === selectedCatInModal);
    const slot = athletes.filter((a) => a.teamId === managedTeam.id && a.categoryId === selectedCatInModal).length;
    const genders = categoryAthleteGenders(cat?.gender);
    setNewAthName(generatePersonName(genders[slot % genders.length], athletes.map((a) => a.name)));
  };

  const handleToggleInitialCategory = (catId) => {
    setSelectedInitialCatIds((prev) =>
      prev.includes(catId) ? prev.filter((id) => id !== catId) : [...prev, catId]
    );
  };

  const handleCreateTeam = (e) => {
    e.preventDefault();
    if (!name.trim()) return;

    const newTeam = addTeam({
      name: name.trim(),
      shortName: name.trim().substring(0, 3).toUpperCase(),
      color,
      captain: captain.trim(),
      contact: contact.trim(),
      city: city.trim(),
      logoText: logoText || '🛡️',
      logoUrl: logoUrl || ''
    });

    // Reset form
    setName('');
    setColor('#06b6d4');
    setCaptain('');
    setContact('');
    setCity('');
    setLogoUrl('');
    setLogoText('⚡');
    setSelectedInitialCatIds([]);
    setShowModal(false);

    // Open management modal for this newly created team immediately
    setManagedTeam(newTeam);
    if (categories.length > 0) {
      setSelectedCatInModal(categories[0].id);
    }
  };

  // Abre a janela da equipe já na categoria clicada (atletas editáveis)
  const openTeamCategory = (team, catId) => {
    setManagedTeam(team);
    setSelectedCatInModal(catId || categories[0]?.id || '');
    setNewAthName('');
  };

  const handleAddAthleteToTeamCategory = (e) => {
    e.preventDefault();
    if (!newAthName.trim() || !managedTeam || !selectedCatInModal) return;

    addAthlete({
      name: newAthName.trim(),
      teamId: managedTeam.id,
      categoryId: selectedCatInModal
    });

    setNewAthName('');
  };

  return (
    <div className="view-container">
      <div className="page-header">
        <div className="page-header-info">
          <h2>
            <Shield size={28} color="#06b6d4" />
            <span>Gestão de Equipes & Categorias</span>
          </h2>
          <p>
            Cadastre as equipes, vincule as categorias em que vão disputar e inscreva os atletas diretamente dentro de cada categoria.
          </p>
        </div>

        <div className="page-header-actions">
          <SampleNamesButton
            label="Gerar Nomes (todas as equipes)"
            disabled={teams.length === 0 || categories.length === 0}
            onGenerate={() => generateSampleAthletes()}
            title={`Cria atletas de exemplo por equipe em cada categoria: ${sport.sampleHint} (só completa as vagas que faltam)`}
          />
          <ClearNamesButton onClear={clearAllAthletes} athleteCount={athletes.length} />
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} />
            <span>Nova Equipe</span>
          </button>
        </div>
      </div>

      {sport.isFutevolei && (
        <div className="glass-card" style={{ marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.6rem', flexWrap: 'wrap' }}>
          <strong style={{ color: '#fff' }}>Quantidade de equipes:</strong>
          {teamCounts.map((n) => (
            <button key={n} type="button" aria-pressed={teams.length === n} className={`btn btn-sm ${teams.length === n ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setTeamCount(n)}>
              {n} equipes
            </button>
          ))}
          <small style={{ color: 'var(--text-secondary)' }}>Cada equipe tem 2 duplas por categoria. Atletas a mais entram como reservas.</small>
        </div>
      )}

      {/* Grid de Equipes */}
      {teams.length === 0 ? (
        <div className="glass-card" style={{ textAlign: 'center', padding: '3rem' }}>
          <Shield size={40} style={{ color: 'var(--text-muted)', margin: '0 auto 1rem' }} />
          <h3>Nenhuma equipe cadastrada</h3>
          <p style={{ color: 'var(--text-secondary)', margin: '0.5rem 0 1.5rem' }}>
            Clique no botão acima para adicionar a primeira equipe do torneio.
          </p>
          <button className="btn btn-primary" onClick={() => setShowModal(true)}>
            <Plus size={16} />
            Cadastrar Equipe
          </button>
        </div>
      ) : (
        <div className="teams-grid">
          {teams.map((team) => {
            const teamAthletes = athletes.filter((a) => a.teamId === team.id);
            // Unique categories this team has athletes in
            const teamCatIds = [...new Set(teamAthletes.map((a) => a.categoryId))];
            const teamCategories = categories.filter((c) => teamCatIds.includes(c.id));
            const standingsData = generalStandings.find((s) => s.team.id === team.id);

            return (
              <div key={team.id} className="team-card">
                <div
                  className="team-card-banner"
                  style={{ background: team.color || '#3b82f6' }}
                />

                <div className="team-card-header">
                  <div
                    className="team-avatar-lg"
                    role="button"
                    tabIndex={0}
                    title="Clique para trocar a logo da equipe"
                    onClick={() => handleOpenEditModal(team)}
                    onKeyDown={(e) => e.key === 'Enter' && handleOpenEditModal(team)}
                    style={{ background: team.color || '#3b82f6', overflow: 'hidden', cursor: 'pointer' }}
                  >
                    {team.logoUrl ? (
                      <img
                        src={team.logoUrl}
                        alt={team.name}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      team.logoText || '🛡️'
                    )}
                  </div>

                  <div className="team-details" style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                      <h3 style={{ whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {team.name}
                      </h3>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 7px', color: '#38bdf8', display: 'flex', alignItems: 'center', gap: '3px' }}
                          onClick={() => handleOpenEditModal(team)}
                          title="Editar dados cadastrais da equipe"
                        >
                          <Edit2 size={12} />
                          <span style={{ fontSize: '0.72rem' }}>Editar</span>
                        </button>
                        <button
                          className="btn btn-secondary btn-sm"
                          style={{ padding: '4px 6px', color: '#f87171' }}
                          onClick={() => {
                            if (window.confirm(`Tem certeza que deseja excluir a equipe "${team.name}"?`)) {
                              deleteTeam(team.id);
                            }
                          }}
                          title="Excluir equipe"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>

                    <div className="team-captain-badge">
                      Capitão: <strong>{team.captain || 'Não informado'}</strong>
                    </div>

                    {team.city && (
                      <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '2px' }}>
                        <MapPin size={11} /> {team.city}
                      </div>
                    )}
                  </div>
                </div>

                {/* Categorias Inscritas desta Equipe */}
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.4rem', textTransform: 'uppercase' }}>
                    Categorias Disputadas ({teamCategories.length})
                  </div>
                  <div style={{ display: 'flex', gap: '4px', flexWrap: 'wrap' }}>
                    {teamCategories.length === 0 ? (
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        Nenhuma categoria associada
                      </span>
                    ) : (
                      teamCategories.map((c) => (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => openTeamCategory(team, c.id)}
                          title={`Ver e editar os atletas de ${team.name} em ${c.name}`}
                          style={{
                            background: 'rgba(6, 182, 212, 0.15)',
                            color: '#22d3ee',
                            padding: '2px 8px',
                            borderRadius: '12px',
                            fontSize: '0.72rem',
                            fontWeight: 700,
                            border: '1px solid rgba(6, 182, 212, 0.3)',
                            cursor: 'pointer'
                          }}
                        >
                          {c.name} ({teamAthletes.filter((a) => a.categoryId === c.id).length})
                        </button>
                      ))
                    )}
                  </div>
                </div>

                {/* Botão de Destaque: Categorias & Atletas da Equipe */}
                <button
                  className="btn btn-primary btn-sm"
                  style={{ width: '100%', marginTop: '0.25rem', gap: '6px' }}
                  onClick={() => openTeamCategory(team)}
                >
                  <Layers size={14} />
                  <span>Cadastrar Categorias & Atletas</span>
                </button>

                <SampleNamesButton
                  small
                  label="Gerar nomes exemplo desta equipe"
                  style={{ width: '100%' }}
                  disabled={categories.length === 0}
                  onGenerate={() => generateSampleAthletes({ teamIds: [team.id] })}
                  title={`Cria atletas de exemplo de ${team.name} em cada categoria: ${sport.sampleHint} (só completa as vagas que faltam)`}
                />

                {/* Elenco Rápido de Atletas */}
                <div>
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: '0.4rem',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--text-secondary)'
                    }}
                  >
                    <span>ELENCO DE ATLETAS ({teamAthletes.length})</span>
                  </div>

                  <div className="team-athletes-list">
                    {teamAthletes.length === 0 ? (
                      <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '0.3rem 0' }}>
                        Nenhum atleta inscrito. Clique no botão acima para adicionar.
                      </p>
                    ) : (
                      teamAthletes.map((ath) => {
                        const cat = categories.find((c) => c.id === ath.categoryId);
                        return (
                          <div key={ath.id} className="athlete-pill">
                            <div>
                              <span>{ath.name}</span>
                            </div>
                            <span className="athlete-cat-tag">
                              {cat?.name || 'Geral'}
                              {sport.isFutevolei && ` • ${ath.pair ? `D${ath.pair}` : 'Res.'}`}
                            </span>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Modal Nova Equipe */}
      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>
                <Shield size={20} color="#06b6d4" />
                <span>Cadastrar Nova Equipe</span>
              </h3>
            </div>
            <form onSubmit={handleCreateTeam}>
              <div className="modal-body">
                <div className="form-group">
                  <label>Nome Completo da Equipe *</label>
                  <div className="input-with-dice">
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder="Ex: Titãs do Beach Tennis Club"
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                    />
                    <DiceInputButton onClick={handleSuggestTeam} title="Gerar equipe exemplo (nome, cor, ícone, capitão e cidade)" />
                  </div>
                </div>

                {/* Upload e Configuração da Logo da Equipe */}
                <div className="form-group">
                  <label>Logo / Escudo da Equipe</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(0,0,0,0.25)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        background: color,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '2px solid rgba(255,255,255,0.2)',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                        fontSize: '1.5rem',
                        flexShrink: 0
                      }}
                    >
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Logo Preview"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        logoText || '🛡️'
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <label
                          className="btn btn-secondary btn-sm"
                          style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', margin: 0 }}
                        >
                          <Upload size={14} />
                          <span>{logoUrl ? 'Alterar Imagem da Logo' : 'Carregar Imagem da Logo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => handleLogoFileChange(e, false)}
                          />
                        </label>

                        {logoUrl && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ color: '#f87171', padding: '4px 8px', fontSize: '0.75rem' }}
                            onClick={() => setLogoUrl('')}
                          >
                            Remover Imagem
                          </button>
                        )}
                      </div>

                      {!logoUrl && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Ou use um emoji:</span>
                          <select
                            className="form-control"
                            style={{ width: '130px', padding: '4px 8px', fontSize: '0.8rem' }}
                            value={logoText}
                            onChange={(e) => setLogoText(e.target.value)}
                          >
                            <option value="⚡">⚡ Raio</option>
                            <option value="🦈">🦈 Tubarão</option>
                            <option value="🦁">🦁 Leão</option>
                            <option value="🔥">🔥 Fogo</option>
                            <option value="🦅">🦅 Águia</option>
                            <option value="🛡️">🛡️ Escudo</option>
                            <option value="👑">👑 Coroa</option>
                            <option value="⭐">⭐ Estrela</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label>Cor Oficial da Equipe</label>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <input
                        type="color"
                        value={color}
                        onChange={(e) => setColor(e.target.value)}
                        style={{
                          width: '44px',
                          height: '38px',
                          borderRadius: '6px',
                          border: 'none',
                          cursor: 'pointer',
                          background: 'transparent'
                        }}
                      />
                      <span style={{ fontSize: '0.85rem', fontFamily: 'monospace' }}>{color}</span>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Cidade / Localidade</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ex: Santos - SP"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-grid-2">
                  <div className="form-group">
                    <label>Capitão / Responsável</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ex: Carlos Silva"
                      value={captain}
                      onChange={(e) => setCaptain(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Telefone / WhatsApp</label>
                    <input
                      type="text"
                      className="form-control"
                      placeholder="Ex: (11) 98888-7777"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                    />
                  </div>
                </div>
              </div>

              <div className="modal-footer">
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => setShowModal(false)}
                >
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar Equipe
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Específico: Categorias & Atletas da Equipe (Acionado pelo botão do card) */}
      {managedTeam && (
        <div className="modal-overlay" onClick={() => setManagedTeam(null)}>
          <div className="modal-content" style={{ maxWidth: '620px' }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                <div
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: '10px',
                    background: managedTeam.color,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1.2rem',
                    color: '#fff',
                    overflow: 'hidden',
                    border: '1px solid rgba(255,255,255,0.2)'
                  }}
                >
                  {managedTeam.logoUrl ? (
                    <img
                      src={managedTeam.logoUrl}
                      alt={managedTeam.name}
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    managedTeam.logoText || '🛡️'
                  )}
                </div>
                <div>
                  <h3 style={{ fontSize: '1.15rem', color: '#fff' }}>
                    {managedTeam.name}
                  </h3>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)' }}>
                    Escolha a categoria para ver, editar ou cadastrar os atletas
                  </span>
                </div>
              </div>
              <button className="modal-close-btn" onClick={() => setManagedTeam(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="modal-body">
              {/* Selecionar Categoria para Cadastrar Atleta */}
              <div className="form-group">
                <label>Selecione a Categoria</label>
                <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap', marginBottom: '0.6rem' }}>
                  {categories.map((c) => {
                    const count = athletes.filter((a) => a.teamId === managedTeam.id && a.categoryId === c.id).length;
                    const active = c.id === selectedCatInModal;
                    return (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => setSelectedCatInModal(c.id)}
                        style={{
                          padding: '4px 10px',
                          borderRadius: '14px',
                          fontSize: '0.75rem',
                          fontWeight: 700,
                          cursor: 'pointer',
                          background: active ? 'var(--teal)' : 'rgba(6, 182, 212, 0.12)',
                          color: active ? '#fff' : '#22d3ee',
                          border: `1px solid ${active ? 'var(--teal)' : 'rgba(6, 182, 212, 0.3)'}`
                        }}
                      >
                        {c.name} ({count})
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Form de Cadastro do Atleta (Apenas Nome Completo) */}
              <form onSubmit={handleAddAthleteToTeamCategory} style={{ background: 'rgba(0,0,0,0.25)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                <div style={{ fontSize: '0.82rem', fontWeight: 700, color: 'var(--accent-cyan)', marginBottom: '0.75rem', textTransform: 'uppercase' }}>
                  Cadastrar Atleta em: {categories.find((c) => c.id === selectedCatInModal)?.name || 'Categoria'}
                </div>

                <div className="form-group" style={{ marginBottom: '0.75rem' }}>
                  <label>Nome Completo do Atleta *</label>
                  <div className="input-with-dice">
                    <input
                      type="text"
                      required
                      className="form-control"
                      placeholder="Ex: Carlos Eduardo Silveira"
                      value={newAthName}
                      onChange={(e) => setNewAthName(e.target.value)}
                    />
                    <DiceInputButton onClick={handleSuggestAthlete} />
                  </div>
                </div>

                <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '8px', flexWrap: 'wrap' }}>
                  <SampleNamesButton
                    label="Gerar atletas exemplo"
                    onGenerate={() => generateSampleAthletes({ teamIds: [managedTeam.id], categoryIds: [selectedCatInModal] })}
                  />
                  <button type="submit" className="btn btn-primary" style={{ height: '38px' }}>
                    <UserPlus size={15} />
                    <span>Adicionar Atleta</span>
                  </button>
                </div>
              </form>

              {/* Atletas Já Inscritos nesta Equipe na Categoria Selecionada */}
              <div style={{ marginTop: '1.25rem' }}>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-secondary)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>
                  Atletas inscritos em {categories.find((c) => c.id === selectedCatInModal)?.name}:
                  <span style={{ textTransform: 'none', fontWeight: 400, marginLeft: '6px', color: 'var(--text-muted)' }}>
                    clique no nome para editar
                  </span>
                </div>

                {athletes.filter((a) => a.teamId === managedTeam.id && a.categoryId === selectedCatInModal).length === 0 ? (
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', fontStyle: 'italic', padding: '0.5rem 0' }}>
                    Nenhum atleta inscrito nesta categoria ainda. Digite o nome completo acima para cadastrar.
                  </p>
                ) : (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', maxHeight: '260px', overflowY: 'auto' }}>
                    {athletes
                      .filter((a) => a.teamId === managedTeam.id && a.categoryId === selectedCatInModal)
                      .sort((a, b) => (sport.isFutevolei ? (a.pair || 9) - (b.pair || 9) : 0))
                      .map((ath, idx, roster) => (
                        <EditableAthleteRow
                          key={ath.id}
                          athlete={ath}
                          index={idx + 1}
                          onSave={(newName) => updateAthlete(ath.id, { name: newName })}
                          onDelete={() => deleteAthlete(ath.id)}
                          pairSelect={
                            sport.isFutevolei && (
                              <select
                                className="form-control"
                                style={{ width: '112px', padding: '6px 8px', flexShrink: 0 }}
                                aria-label={`Dupla de ${ath.name}`}
                                value={ath.pair || ''}
                                onChange={(e) => updateAthlete(ath.id, { pair: Number(e.target.value) || null })}
                              >
                                {PAIRS.map((n) => (
                                  <option key={n} value={n} disabled={ath.pair !== n && roster.filter((a) => a.pair === n).length >= 2}>
                                    Dupla {n}
                                  </option>
                                ))}
                                <option value="">Reserva</option>
                              </select>
                            )
                          }
                        />
                      ))}
                  </div>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-secondary" onClick={() => setManagedTeam(null)}>
                Concluir
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Editar Equipe */}
      {editingTeam && (
        <div className="modal-overlay" onClick={() => setEditingTeam(null)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ maxWidth: '520px' }}>
            <div className="modal-header">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
                <div
                  style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '8px',
                    background: editColor,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '1rem',
                    color: '#fff',
                    overflow: 'hidden'
                  }}
                >
                  {editLogoUrl ? (
                    <img
                      src={editLogoUrl}
                      alt="Logo"
                      style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                    />
                  ) : (
                    editLogoText || '🛡️'
                  )}
                </div>
                <h3>Editar Equipe: {editingTeam.name}</h3>
              </div>
              <button
                className="btn-icon"
                onClick={() => setEditingTeam(null)}
                style={{ background: 'transparent', border: 'none', color: '#fff', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSaveEditedTeam}>
              <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <div className="form-group">
                  <label>Nome Completo da Equipe *</label>
                  <input
                    type="text"
                    className="form-control"
                    required
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                  />
                </div>

                {/* Upload e Edição da Logo da Equipe */}
                <div className="form-group">
                  <label>Logo / Escudo da Equipe</label>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', background: 'rgba(0,0,0,0.25)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-color)' }}>
                    <div
                      style={{
                        width: '56px',
                        height: '56px',
                        borderRadius: '12px',
                        background: editColor,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        overflow: 'hidden',
                        border: '2px solid rgba(255,255,255,0.2)',
                        boxShadow: '0 4px 10px rgba(0,0,0,0.3)',
                        fontSize: '1.5rem',
                        flexShrink: 0
                      }}
                    >
                      {editLogoUrl ? (
                        <img
                          src={editLogoUrl}
                          alt="Logo Preview"
                          style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                        />
                      ) : (
                        editLogoText || '🛡️'
                      )}
                    </div>

                    <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', flex: 1 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                        <label
                          className="btn btn-secondary btn-sm"
                          style={{ cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', margin: 0 }}
                        >
                          <Upload size={14} />
                          <span>{editLogoUrl ? 'Alterar Imagem da Logo' : 'Carregar Imagem da Logo'}</span>
                          <input
                            type="file"
                            accept="image/*"
                            style={{ display: 'none' }}
                            onChange={(e) => handleLogoFileChange(e, true)}
                          />
                        </label>

                        {editLogoUrl && (
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            style={{ color: '#f87171', padding: '4px 8px', fontSize: '0.75rem' }}
                            onClick={() => setEditLogoUrl('')}
                          >
                            Remover Imagem
                          </button>
                        )}
                      </div>

                      {!editLogoUrl && (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Ou use um emoji:</span>
                          <select
                            className="form-control"
                            style={{ width: '130px', padding: '4px 8px', fontSize: '0.8rem' }}
                            value={editLogoText}
                            onChange={(e) => setEditLogoText(e.target.value)}
                          >
                            <option value="⚡">⚡ Raio</option>
                            <option value="🦈">🦈 Tubarão</option>
                            <option value="🦁">🦁 Leão</option>
                            <option value="🔥">🔥 Fogo</option>
                            <option value="🦅">🦅 Águia</option>
                            <option value="🛡️">🛡️ Escudo</option>
                            <option value="👑">👑 Coroa</option>
                            <option value="⭐">⭐ Estrela</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="form-group">
                  <label>Cor de Destaque do Time</label>
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                    <input
                      type="color"
                      style={{ width: '45px', height: '38px', borderRadius: '4px', border: 'none', cursor: 'pointer', background: 'transparent' }}
                      value={editColor}
                      onChange={(e) => setEditColor(e.target.value)}
                    />
                    <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                      {['#06b6d4', '#3b82f6', '#00a896', '#ffb703', '#ef4444', '#8b5cf6', '#ec4899'].map((c) => (
                        <div
                          key={c}
                          onClick={() => setEditColor(c)}
                          style={{
                            width: '24px',
                            height: '24px',
                            borderRadius: '50%',
                            background: c,
                            cursor: 'pointer',
                            border: editColor === c ? '2px solid #fff' : '2px solid transparent',
                            transform: editColor === c ? 'scale(1.15)' : 'none',
                            transition: 'all 0.15s ease'
                          }}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
                  <div className="form-group">
                    <label>Nome do Capitão</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editCaptain}
                      onChange={(e) => setEditCaptain(e.target.value)}
                    />
                  </div>

                  <div className="form-group">
                    <label>Telefone / WhatsApp</label>
                    <input
                      type="text"
                      className="form-control"
                      value={editContact}
                      onChange={(e) => setEditContact(e.target.value)}
                    />
                  </div>
                </div>

                <div className="form-group">
                  <label>Cidade / Clube Sede</label>
                  <input
                    type="text"
                    className="form-control"
                    value={editCity}
                    onChange={(e) => setEditCity(e.target.value)}
                  />
                </div>
              </div>

              <div className="modal-footer">
                <button type="button" className="btn btn-secondary" onClick={() => setEditingTeam(null)}>
                  Cancelar
                </button>
                <button type="submit" className="btn btn-primary">
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

/** Linha de atleta com o nome editável: salva ao sair do campo ou ao apertar Enter (Esc desfaz). */
const EditableAthleteRow = ({ athlete, index, onSave, onDelete, pairSelect }) => {
  const [value, setValue] = useState(athlete.name);
  const [saved, setSaved] = useState(false);

  const commit = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      setValue(athlete.name);
      return;
    }
    if (trimmed !== athlete.name) {
      onSave(trimmed);
      setSaved(true);
      setTimeout(() => setSaved(false), 1800);
    }
  };

  return (
    <div
      style={{
        background: 'rgba(0,0,0,0.3)',
        padding: '0.35rem 0.6rem',
        borderRadius: 'var(--radius-sm)',
        display: 'flex',
        alignItems: 'center',
        flexWrap: 'wrap', // no celular, a dupla desce para a segunda linha
        gap: '8px',
        fontSize: '0.85rem'
      }}
    >
      <span style={{ color: 'var(--text-muted)', fontWeight: 700, minWidth: '18px' }}>{index}.</span>
      <input
        type="text"
        className="form-control"
        aria-label={`Nome do atleta ${index}`}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        onBlur={commit}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            e.currentTarget.blur();
          } else if (e.key === 'Escape') {
            setValue(athlete.name);
          }
        }}
        style={{ flex: '1 1 170px', minWidth: 0, padding: '6px 10px', fontWeight: 600 }}
      />
      {pairSelect}
      {saved ? (
        <CheckCircle size={15} color="var(--teal)" aria-label="Nome salvo" />
      ) : (
        <Edit2 size={13} color="var(--text-muted)" />
      )}
      <button
        type="button"
        style={{ background: 'transparent', color: '#f87171', padding: '2px', border: 'none', cursor: 'pointer' }}
        onClick={onDelete}
        title="Remover atleta"
      >
        <Trash2 size={13} />
      </button>
    </div>
  );
};
