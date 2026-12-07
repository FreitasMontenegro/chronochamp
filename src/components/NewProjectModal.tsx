import React, { useState } from 'react';
import { Plus, Trophy, Sparkles, FolderUp, Globe, Shield, Calendar, X, Layers, Check, FileCode, Upload, AlertCircle, CheckCircle } from 'lucide-react';
import { ProjectState, YearCell } from '../types';
import { DEFAULT_PROJECT, INITIAL_IMAGE_BANK, generateCells } from '../data/initialData';
import { CLEAN_TEMPLATES, buildProjectFromCleanTemplate } from '../data/cleanTemplates';

interface NewProjectModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreateProject: (project: ProjectState) => void;
  onLoadProjectJson: (project: ProjectState) => void;
}

export const NewProjectModal: React.FC<NewProjectModalProps> = ({
  isOpen,
  onClose,
  onCreateProject,
  onLoadProjectJson,
}) => {
  const [activeTab, setActiveTab] = useState<'clean' | 'custom' | 'example' | 'json'>('clean');
  const [selectedCleanId, setSelectedCleanId] = useState<string>('clean_dark_poster_45');

  // Custom Form
  const [projectName, setProjectName] = useState('Campeonato Nacional de Clubes');
  const [startYear, setStartYear] = useState<number>(2000);
  const [endYear, setEndYear] = useState<number>(2026);
  const [yearStep, setYearStep] = useState<number>(1);
  const [columns, setColumns] = useState<number>(6);
  const [uploadError, setUploadError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleCreate = () => {
    if (activeTab === 'clean') {
      const targetTmpl = CLEAN_TEMPLATES.find((t) => t.id === selectedCleanId) || CLEAN_TEMPLATES[0];
      const newProj = buildProjectFromCleanTemplate(targetTmpl);
      onCreateProject(newProj);
      onClose();
      return;
    }

    if (activeTab === 'example') {
      onCreateProject({
        ...DEFAULT_PROJECT,
        id: 'proj_example_' + Date.now(),
        updatedAt: Date.now(),
      });
      onClose();
      return;
    }

    // Custom blank template
    const cells: YearCell[] = [];
    for (let y = startYear; y <= endYear; y += yearStep) {
      cells.push({
        id: `cell-${y}`,
        year: y,
        imageId: null,
      });
    }

    const newProject: ProjectState = {
      ...DEFAULT_PROJECT,
      id: 'proj_custom_' + Date.now(),
      name: projectName.trim() || 'Meu Torneio',
      title: {
        ...DEFAULT_PROJECT.title,
        text: projectName.toUpperCase(),
        subtitle: 'HISTÓRIA DOS CAMPEÕES',
      },
      grid: {
        ...DEFAULT_PROJECT.grid,
        startYear,
        endYear,
        yearStep,
        columns,
      },
      cells,
      updatedAt: Date.now(),
    };

    onCreateProject(newProject);
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string) as ProjectState;
          if (parsed.canvas && parsed.grid && parsed.cells) {
            onLoadProjectJson(parsed);
            onClose();
          } else {
            setUploadError('Formato de arquivo JSON inválido.');
          }
        } catch {
          setUploadError('Erro ao carregar o arquivo do projeto.');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-3xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Plus className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Criar Novo Projeto</h3>
              <p className="text-xs text-neutral-400">
                Selecione um template virgem (sem clubes) ou monte um grid sob medida
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab switchers */}
        <div className="flex border-b border-neutral-800 bg-neutral-950/60 px-6 pt-3 gap-2">
          <button
            onClick={() => setActiveTab('clean')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'clean'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Layers className="w-4 h-4 text-indigo-400" />
            <span>Templates Virgens (Sem Clubes)</span>
          </button>

          <button
            onClick={() => setActiveTab('custom')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'custom'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Sparkles className="w-4 h-4 text-cyan-400" />
            <span>Grid Sob Medida (Personalizado)</span>
          </button>

          <button
            onClick={() => setActiveTab('example')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'example'
                ? 'border-indigo-500 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Trophy className="w-4 h-4 text-amber-400" />
            <span>Exemplo Preenchido (Premier League)</span>
          </button>

          <button
            onClick={() => setActiveTab('json')}
            className={`pb-3 px-3 text-xs font-bold border-b-2 flex items-center gap-2 transition-colors ${
              activeTab === 'json'
                ? 'border-emerald-500 text-white'
                : 'border-transparent text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <FileCode className="w-4 h-4 text-emerald-400" />
            <span>Exportado do JSON (Importar)</span>
          </button>
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* TAB 1: CLEAN TEMPLATES */}
          {activeTab === 'clean' && (
            <div className="space-y-4">
              <span className="text-xs text-neutral-400 block">
                Modelos prontos e calibrados para estética esportiva internacional, com todos os escudos vazios:
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {CLEAN_TEMPLATES.map((tmpl) => {
                  const isSelected = selectedCleanId === tmpl.id;
                  const totalYears = Math.floor((tmpl.endYear - tmpl.startYear) / tmpl.yearStep) + 1;

                  return (
                    <div
                      key={tmpl.id}
                      onClick={() => setSelectedCleanId(tmpl.id)}
                      className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between ${
                        isSelected
                          ? 'border-indigo-500 bg-indigo-600/15 ring-1 ring-indigo-500/50'
                          : 'border-neutral-800 bg-neutral-800/40 hover:bg-neutral-800 text-neutral-300'
                      }`}
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-1">
                          <span className="text-sm font-bold text-white">{tmpl.name}</span>
                          <span className="text-[10px] font-semibold text-neutral-400 bg-neutral-800 px-2 py-0.5 rounded">
                            {tmpl.aspectRatio}
                          </span>
                        </div>
                        <p className="text-xs text-neutral-400 line-clamp-2">{tmpl.tagline}</p>
                      </div>

                      <div className="pt-3 mt-3 border-t border-neutral-800/60 flex items-center justify-between text-[11px] text-neutral-400 font-mono">
                        <span>{tmpl.startYear} a {tmpl.endYear} ({totalYears} anos)</span>
                        <div className={`w-4 h-4 rounded-full border flex items-center justify-center ${isSelected ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-neutral-700'}`}>
                          {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* TAB 2: CUSTOM GRID FORM */}
          {activeTab === 'custom' && (
            <div className="p-4 bg-neutral-950/60 border border-neutral-800 rounded-xl space-y-4">
              <div>
                <label className="text-xs text-neutral-400">Nome do Torneio / Título</label>
                <input
                  type="text"
                  value={projectName}
                  onChange={(e) => setProjectName(e.target.value)}
                  className="w-full mt-1 px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white"
                  placeholder="Ex: Libertadores da América, Champions League, Liga Municipal"
                />
              </div>

              <div className="grid grid-cols-4 gap-3">
                <div>
                  <label className="text-[11px] text-neutral-400">Ano Inicial</label>
                  <input
                    type="number"
                    value={startYear}
                    onChange={(e) => setStartYear(parseInt(e.target.value) || 2000)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-neutral-400">Ano Final</label>
                  <input
                    type="number"
                    value={endYear}
                    onChange={(e) => setEndYear(parseInt(e.target.value) || 2026)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-neutral-400">Salto (Anos)</label>
                  <input
                    type="number"
                    min="1"
                    max="10"
                    value={yearStep}
                    onChange={(e) => setYearStep(parseInt(e.target.value) || 1)}
                    className="w-full mt-1 px-2.5 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
                <div>
                  <label className="text-[11px] text-neutral-400">Colunas (até 15)</label>
                  <input
                    type="number"
                    min="1"
                    max="15"
                    value={columns}
                    onChange={(e) => setColumns(Math.min(15, Math.max(1, parseInt(e.target.value) || 6)))}
                    className="w-full mt-1 px-2.5 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: EXAMPLE DEMO */}
          {activeTab === 'example' && (
            <div className="p-4 bg-neutral-950/60 border border-neutral-800 rounded-xl space-y-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-white">Premier League Completa (1993 a 2026)</h4>
                  <p className="text-xs text-neutral-400">
                    Carrega o pôster clássico da imagem com todos os 34 anos já preenchidos e escudos organizados.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: IMPORT FROM EXPORTED JSON */}
          {activeTab === 'json' && (
            <div className="space-y-4">
              <div className="p-4 bg-emerald-950/20 border border-emerald-800/40 rounded-xl">
                <div className="flex items-start gap-3">
                  <div className="w-9 h-9 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <FileCode className="w-5 h-5" />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-white">Criar Projeto a Partir de JSON Exportado</h4>
                    <p className="text-xs text-neutral-400 mt-0.5">
                      Restaure com precisão um pôster esportivo salvo ou compartilhado em formato .json. Todos os anos, células, escudos do banco de imagens, alinhamento, dimensões e configurações serão recriados instantaneamente.
                    </p>
                  </div>
                </div>
              </div>

              <div className="border-2 border-dashed border-neutral-700 hover:border-emerald-500 rounded-2xl p-8 text-center transition-all bg-neutral-950/50 flex flex-col items-center justify-center gap-3">
                <div className="w-14 h-14 rounded-2xl bg-neutral-900 border border-neutral-800 flex items-center justify-center text-emerald-400 shadow-inner">
                  <Upload className="w-7 h-7" />
                </div>
                <div>
                  <p className="text-sm font-bold text-white">Selecione seu arquivo de projeto exportado</p>
                  <p className="text-xs text-neutral-400 mt-1">
                    Suporta arquivos <span className="font-mono text-emerald-400">.json</span> gerados pelo ChronoChamp Pro
                  </p>
                </div>

                <label className="cursor-pointer mt-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-emerald-600/20 transition-all hover:scale-105">
                  <FolderUp className="w-4 h-4" />
                  <span>Escolher Arquivo .JSON do Computador</span>
                  <input
                    type="file"
                    accept=".json,application/json"
                    className="hidden"
                    onChange={handleFileUpload}
                  />
                </label>
              </div>
            </div>
          )}

          {uploadError && (
            <div className="p-2.5 rounded-xl bg-rose-950/70 border border-rose-800 text-xs text-rose-200 flex items-center justify-between">
              <span>{uploadError}</span>
              <button onClick={() => setUploadError(null)} className="text-rose-400 hover:text-white p-0.5">✕</button>
            </div>
          )}

          {/* Load existing project file */}
          <div className="pt-2 flex items-center justify-between border-t border-neutral-800 text-xs text-neutral-400">
            <span>Ou carregue um arquivo existente salvo anteriormente:</span>
            <label className="cursor-pointer text-indigo-400 hover:text-indigo-300 font-semibold flex items-center gap-1.5">
              <FolderUp className="w-3.5 h-3.5" />
              <span>Importar Arquivo (.JSON)</span>
              <input
                type="file"
                accept=".json"
                className="hidden"
                onChange={handleFileUpload}
              />
            </label>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleCreate}
            className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-md flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Criar Projeto</span>
          </button>
        </div>
      </div>
    </div>
  );
};
