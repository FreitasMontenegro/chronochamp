import React, { useState } from 'react';
import {
  Trophy,
  Layout,
  Plus,
  FolderOpen,
  Sparkles,
  ArrowRight,
  Shield,
  Layers,
  Palette,
  FileCheck,
  ChevronRight,
  Download,
  Calendar,
  Zap,
  ExternalLink,
  Image as ImageIcon,
  Clock,
  Maximize2
} from 'lucide-react';
import { CLEAN_TEMPLATES, CleanTemplateDef, buildProjectFromCleanTemplate } from '../data/cleanTemplates';
import { ProjectState, ProjectFolder } from '../types';
import { DEFAULT_PROJECT } from '../data/initialData';

interface HomeScreenProps {
  onStartNewWithTemplate: (project: ProjectState) => void;
  onOpenExistingProject: (project: ProjectState) => void;
  onSelectProjectInMode?: (project: ProjectState, mode: 'editor' | 'spreadsheet' | 'rankings' | 'imageBank') => void;
  hasSavedProject: boolean;
  savedProjectName?: string;
  onContinueCurrent: () => void;
  savedProjects?: ProjectState[];
  folders?: ProjectFolder[];
  onOpenProjectWizard?: () => void;
  onOpenProjectsManager?: () => void;
  activeProjectId?: string;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onStartNewWithTemplate,
  onOpenExistingProject,
  onSelectProjectInMode,
  hasSavedProject,
  savedProjectName,
  onContinueCurrent,
  savedProjects = [],
  folders = [],
  onOpenProjectWizard,
  onOpenProjectsManager,
  activeProjectId,
}) => {
  const [selectedSavedFolder, setSelectedSavedFolder] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [uploadError, setUploadError] = useState<string | null>(null);

  const categories = ['Todos', 'Internacional', 'Futebol Nacional', 'Copas & Torneios', 'Pôster Geral'];

  const filteredTemplates = selectedCategory === 'Todos'
    ? CLEAN_TEMPLATES
    : CLEAN_TEMPLATES.filter((t) => t.category === selectedCategory);

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string) as ProjectState;
          if (parsed.canvas && parsed.grid && parsed.cells) {
            onOpenExistingProject(parsed);
            setUploadError(null);
          } else {
            setUploadError('Arquivo JSON com estrutura inválida ou incompleta.');
          }
        } catch {
          setUploadError('Erro ao abrir arquivo JSON. Verifique se o arquivo está corrompido.');
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="flex-1 bg-gradient-to-b from-neutral-950 via-neutral-900 to-neutral-950 overflow-y-auto select-none min-h-screen">
      {/* Hero Banner Section */}
      <div className="relative border-b border-neutral-800/80 bg-[radial-gradient(ellipse_80%_80%_at_50%_-20%,rgba(99,102,241,0.15),rgba(255,255,255,0))] px-6 py-10 md:py-14 text-center">
        <div className="max-w-4xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full border border-indigo-500/30 bg-indigo-500/10 text-indigo-300 text-xs font-semibold tracking-wide">
            <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
            <span>Estúdio Profissional de Diagramação Esportiva</span>
          </div>

          <h1 className="text-4xl md:text-5xl font-black text-white tracking-tight uppercase">
            ChronoChamp <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-cyan-400">Pro</span>
          </h1>

          <p className="text-neutral-400 text-sm md:text-base max-w-2xl mx-auto leading-relaxed">
            Crie infográficos e pôsteres de campeões históricos com templates virgens de grid, alinhamento magnético inteligente, importação de PNGs sem extensão e exportação de alta resolução para impressão gráfica.
          </p>

          {uploadError && (
            <div className="max-w-md mx-auto p-3 rounded-xl bg-rose-950/70 border border-rose-800 text-xs text-rose-200 flex items-center justify-between gap-3 animate-in fade-in">
              <span>{uploadError}</span>
              <button
                onClick={() => setUploadError(null)}
                className="text-rose-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>
          )}

          {/* Primary Quick Actions Row */}
          <div className="flex flex-wrap items-center justify-center gap-3 pt-3">
            {onOpenProjectWizard && (
              <button
                onClick={onOpenProjectWizard}
                className="px-6 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg shadow-indigo-600/30 flex items-center gap-2 transition-all hover:scale-[1.02]"
              >
                <Plus className="w-4 h-4" />
                <span>Criar Novo Projeto (Passo a Passo)</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}

            {hasSavedProject && (
              <button
                onClick={onContinueCurrent}
                className="px-4 py-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 text-white font-semibold text-xs border border-neutral-700 flex items-center gap-2 transition-all"
              >
                <Layout className="w-4 h-4 text-cyan-400" />
                <span>Continuar ({savedProjectName || 'Projeto Atual'})</span>
              </button>
            )}

            {onOpenProjectsManager && savedProjects.length > 0 && (
              <button
                onClick={onOpenProjectsManager}
                className="px-4 py-3 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white font-semibold text-xs border border-neutral-700 flex items-center gap-2 transition-all"
              >
                <FolderOpen className="w-4 h-4 text-indigo-400" />
                <span>Meus Projetos ({savedProjects.length})</span>
              </button>
            )}

            <label className="px-4 py-3 rounded-xl bg-neutral-800/80 hover:bg-neutral-700 text-neutral-300 hover:text-white font-semibold text-xs border border-neutral-700 cursor-pointer flex items-center gap-2 transition-all">
              <Download className="w-4 h-4 text-emerald-400 rotate-180" />
              <span>Importar JSON</span>
              <input type="file" accept=".json" className="hidden" onChange={handleFileUpload} />
            </label>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-6 py-8 space-y-10">
        {/* ================= SECTION: MEUS PROJETOS SALVOS NA NUVEM ================= */}
        {savedProjects.length > 0 && (
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center">
                  <FolderOpen className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-lg font-bold text-white tracking-tight flex items-center gap-2">
                    <span>Projetos Salvos na Nuvem do App</span>
                    <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-neutral-800 text-neutral-300 border border-neutral-700">
                      {savedProjects.length}
                    </span>
                  </h3>
                  <p className="text-xs text-neutral-400">
                    Acesse cada projeto diretamente no Editor, Planilha, Ranking ou Banco de Imagens.
                  </p>
                </div>
              </div>

              {onOpenProjectsManager && (
                <button
                  onClick={onOpenProjectsManager}
                  className="text-xs font-semibold text-indigo-400 hover:text-indigo-300 flex items-center gap-1 transition-colors self-start sm:self-auto"
                >
                  <span>Gerenciar Pastas & Projetos</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Folder Filter Tabs */}
            {folders.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pb-1">
                <button
                  onClick={() => setSelectedSavedFolder('all')}
                  className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${
                    selectedSavedFolder === 'all'
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'bg-neutral-900 text-neutral-400 hover:text-white border border-neutral-800 hover:border-neutral-700'
                  }`}
                >
                  Todas as Pastas ({savedProjects.length})
                </button>

                {folders.map((f) => {
                  const isSelected = selectedSavedFolder === f.id;
                  const count = savedProjects.filter((p) => (p.folderId || 'folder_geral') === f.id).length;
                  return (
                    <button
                      key={f.id}
                      onClick={() => setSelectedSavedFolder(f.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 border ${
                        isSelected
                          ? 'bg-neutral-800 text-white border-indigo-500 shadow-xs'
                          : 'bg-neutral-900 text-neutral-400 hover:text-white border-neutral-800 hover:border-neutral-700'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: f.color || '#6366f1' }}
                      />
                      <span>{f.name}</span>
                      <span className="text-[10px] font-mono text-neutral-500 bg-neutral-950 px-1.5 py-0.2 rounded">
                        {count}
                      </span>
                    </button>
                  );
                })}
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {savedProjects
                .filter((p) => selectedSavedFolder === 'all' || (p.folderId || 'folder_geral') === selectedSavedFolder)
                .slice(0, 6)
                .map((proj) => {
                  const isActive = proj.id === activeProjectId;
                  const totalYears = proj.cells?.length || 0;
                  const imagesCount = proj.imageBank?.length || 0;
                  const projFolder = folders.find((f) => f.id === (proj.folderId || 'folder_geral'));

                  const handleOpenMode = (mode: 'editor' | 'spreadsheet' | 'rankings' | 'imageBank') => {
                    if (onSelectProjectInMode) {
                      onSelectProjectInMode(proj, mode);
                    } else {
                      onOpenExistingProject(proj);
                    }
                  };

                  return (
                    <div
                      key={proj.id}
                      className={`group relative rounded-2xl border p-4 transition-all flex flex-col justify-between overflow-hidden ${
                        isActive
                          ? 'bg-neutral-900 border-indigo-500/80 shadow-lg shadow-indigo-500/10'
                          : 'bg-neutral-900/60 border-neutral-800 hover:border-neutral-700 hover:bg-neutral-900'
                      }`}
                    >
                      <div
                        onClick={() => handleOpenMode('editor')}
                        className="w-full h-20 rounded-xl p-2.5 border border-white/10 flex flex-col justify-between shadow-inner relative overflow-hidden mb-3 cursor-pointer"
                        style={{
                          background: proj.canvas?.backgroundGradient?.enabled
                            ? `linear-gradient(135deg, ${proj.canvas.backgroundGradient.color1}, ${proj.canvas.backgroundGradient.color2})`
                            : proj.canvas?.backgroundColor || '#110931',
                        }}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-[9px] font-mono uppercase tracking-wider text-white/70 px-1.5 py-0.5 rounded bg-black/40">
                            {proj.canvas?.width}×{proj.canvas?.height} px ({proj.canvas?.preset || '4:5'})
                          </span>

                          <div className="flex items-center gap-1">
                            {projFolder && (
                              <span
                                className="text-[9px] font-semibold text-white px-2 py-0.5 rounded-full"
                                style={{ backgroundColor: `${projFolder.color || '#6366f1'}cc` }}
                              >
                                {projFolder.name}
                              </span>
                            )}
                            {isActive && (
                              <span className="text-[9px] font-bold text-emerald-300 bg-emerald-950/80 border border-emerald-700/80 px-2 py-0.5 rounded-full">
                                Atual
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="text-center font-bold text-white text-xs uppercase line-clamp-1">
                          {proj.title?.text || proj.name}
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h4
                          onClick={() => handleOpenMode('editor')}
                          className="text-sm font-bold text-white group-hover:text-indigo-300 transition-colors truncate cursor-pointer"
                        >
                          {proj.name}
                        </h4>
                        <div className="flex items-center gap-3 text-[11px] text-neutral-400">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-neutral-500" />
                            <span>{totalYears} anos</span>
                          </span>
                          <span className="flex items-center gap-1">
                            <ImageIcon className="w-3 h-3 text-neutral-500" />
                            <span>{imagesCount} escudos</span>
                          </span>
                        </div>
                      </div>

                      {/* Direct access shortcuts (editor, planilha, ranking, banco) */}
                      <div className="pt-3 mt-3 border-t border-neutral-800/80 space-y-1.5">
                        <div className="grid grid-cols-4 gap-1 text-[11px] font-semibold">
                          <button
                            onClick={() => handleOpenMode('editor')}
                            className="py-1 px-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 text-neutral-200 hover:text-white transition-colors text-center border border-neutral-700/50"
                            title="Abrir no Editor"
                          >
                            Editor
                          </button>
                          <button
                            onClick={() => handleOpenMode('spreadsheet')}
                            className="py-1 px-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 text-emerald-300 hover:text-emerald-200 transition-colors text-center border border-neutral-700/50"
                            title="Abrir no Modo Planilha .CSV"
                          >
                            Planilha
                          </button>
                          <button
                            onClick={() => handleOpenMode('rankings')}
                            className="py-1 px-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 text-amber-300 hover:text-amber-200 transition-colors text-center border border-neutral-700/50"
                            title="Abrir no Ranking de Campeões"
                          >
                            Ranking
                          </button>
                          <button
                            onClick={() => handleOpenMode('imageBank')}
                            className="py-1 px-1.5 rounded-lg bg-neutral-800/80 hover:bg-neutral-700 text-cyan-300 hover:text-cyan-200 transition-colors text-center border border-neutral-700/50"
                            title="Abrir Banco de Imagens"
                          >
                            Banco
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* ================= SECTION: CLEAN TEMPLATES GALLERY ================= */}
        <div className="space-y-6">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                <Layers className="w-4 h-4" />
                <span>Templates Virgens Prontos</span>
              </div>
              <h2 className="text-2xl font-bold text-white tracking-tight mt-1">
                Escolha um Template em Branco para Começar
              </h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Todos os modelos vêm virgens (sem clubes pré-atribuídos) com grids e títulos alinhados para você inserir seu banco de imagens.
              </p>
            </div>

            {/* Category Filter Pills */}
            <div className="flex flex-wrap items-center gap-1.5 bg-neutral-900/80 p-1 rounded-xl border border-neutral-800">
              {categories.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setSelectedCategory(cat)}
                  className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                    selectedCategory === cat
                      ? 'bg-indigo-600 text-white shadow-xs'
                      : 'text-neutral-400 hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Template Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredTemplates.map((tmpl) => {
              const totalYears = Math.floor((tmpl.endYear - tmpl.startYear) / tmpl.yearStep) + 1;

              return (
                <div
                  key={tmpl.id}
                  onClick={() => {
                    const proj = buildProjectFromCleanTemplate(tmpl);
                    onStartNewWithTemplate(proj);
                  }}
                  className="group relative bg-neutral-900/90 border border-neutral-800 hover:border-indigo-500/60 rounded-2xl p-5 cursor-pointer transition-all hover:shadow-xl hover:shadow-indigo-500/10 hover:-translate-y-1 flex flex-col justify-between overflow-hidden"
                >
                  {/* Background decorative gradient match */}
                  <div
                    className="absolute top-0 right-0 w-32 h-32 rounded-full opacity-20 filter blur-2xl pointer-events-none transition-opacity group-hover:opacity-40"
                    style={{ backgroundColor: tmpl.bgGradient.color1 }}
                  />

                  <div className="space-y-4">
                    {/* Aspect Ratio Badge & Category */}
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] font-bold text-indigo-300 bg-indigo-950/70 border border-indigo-800/80 px-2 py-0.5 rounded-md uppercase tracking-wider flex items-center gap-1">
                        <Maximize2 className="w-3 h-3" />
                        <span>{tmpl.aspectRatio} · {tmpl.width}×{tmpl.height} px</span>
                      </span>
                      <span className="text-[11px] font-medium text-neutral-400">
                        {tmpl.category}
                      </span>
                    </div>

                    {/* Visual Mini Mockup of Grid */}
                    <div
                      className="w-full h-32 rounded-xl p-3 flex flex-col justify-between border border-neutral-700/60 shadow-inner overflow-hidden"
                      style={{
                        background: `linear-gradient(135deg, ${tmpl.bgGradient.color1}, ${tmpl.bgGradient.color2})`,
                      }}
                    >
                      <div className="text-[8px] font-mono tracking-widest text-center text-white/50 uppercase">
                        {tmpl.headerBannerText}
                      </div>

                      <div className="text-center font-black uppercase text-white/90 text-xs tracking-tight line-clamp-1">
                        {tmpl.title}
                      </div>

                      {/* Mini cells matrix representation */}
                      <div
                        className="grid gap-1 mt-1 opacity-60"
                        style={{
                          gridTemplateColumns: `repeat(${tmpl.columns}, minmax(0, 1fr))`,
                        }}
                      >
                        {Array.from({ length: Math.min(totalYears, tmpl.columns * 3) }).map((_, i) => (
                          <div
                            key={i}
                            className="h-4 rounded border border-white/20 bg-white/5 flex items-center justify-center"
                          >
                            <Shield className="w-2.5 h-2.5 text-white/40" />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Title & Tagline */}
                    <div>
                      <h3 className="text-base font-bold text-white group-hover:text-indigo-300 transition-colors">
                        {tmpl.name}
                      </h3>
                      <p className="text-xs text-neutral-400 mt-1 line-clamp-2 leading-relaxed">
                        {tmpl.tagline}
                      </p>
                    </div>
                  </div>

                  {/* Footer specs & Call to action */}
                  <div className="pt-4 mt-4 border-t border-neutral-800/80 flex items-center justify-between text-xs text-neutral-400">
                    <div className="flex items-center gap-2 font-mono text-[11px]">
                      <Calendar className="w-3.5 h-3.5 text-neutral-500" />
                      <span>{tmpl.startYear} a {tmpl.endYear} ({totalYears} edições)</span>
                    </div>
                    <span className="font-semibold text-indigo-400 flex items-center gap-1 group-hover:translate-x-0.5 transition-transform">
                      <span>Usar Template</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="pt-8 border-t border-neutral-800 grid grid-cols-1 md:grid-cols-3 gap-5">
          <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 flex items-center justify-center shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Histórico Ctrl + Z</h4>
              <p className="text-xs text-neutral-400 mt-0.5">
                Desfaça e refaça qualquer modificação, substituição de escudos ou ajuste de grid instantaneamente.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0">
              <Palette className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Editor Completo de Título</h4>
              <p className="text-xs text-neutral-400 mt-0.5">
                Altere tipografia, subtítulo, espaçamento, sombras, cores e reposicione livremente na tela.
              </p>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-neutral-900/60 border border-neutral-800 flex items-start gap-3">
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <Download className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-bold text-white uppercase tracking-wider">Exportação Vetorial & PDF</h4>
              <p className="text-xs text-neutral-400 mt-0.5">
                Gere arquivos PDF reais prontos para impressão gráfica profissional e SVG vetorial editável.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
