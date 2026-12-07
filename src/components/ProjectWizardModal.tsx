import React, { useState } from 'react';
import {
  Trophy,
  Plus,
  Upload,
  Image as ImageIcon,
  Check,
  ChevronRight,
  ArrowLeft,
  X,
  Sparkles,
  Maximize2,
  Calendar,
  Layers,
  Palette,
  Info,
  Trash2,
  HelpCircle,
  FileText,
  Download,
  AlertCircle,
  FileCode,
  CheckCircle,
  FolderOpen
} from 'lucide-react';
import { AspectRatioPreset, ImageBankItem, ProjectState, YearCell, ProjectFolder } from '../types';
import { CLEAN_TEMPLATES, CleanTemplateDef, buildProjectFromCleanTemplate } from '../data/cleanTemplates';
import { INITIAL_IMAGE_BANK } from '../data/initialData';

interface ProjectWizardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onFinishCreateProject: (project: ProjectState) => void;
  folders?: ProjectFolder[];
  initialFolderId?: string;
}

export const ProjectWizardModal: React.FC<ProjectWizardModalProps> = ({
  isOpen,
  onClose,
  onFinishCreateProject,
  folders = [],
  initialFolderId,
}) => {
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Step 1: Project Details
  const [projectName, setProjectName] = useState('Campeonato Nacional de Clubes');
  const [subtitle, setSubtitle] = useState('HISTÓRIA DOS CAMPEÕES');
  const [selectedFolderId, setSelectedFolderId] = useState<string>(initialFolderId || 'folder_geral');
  const [startYear, setStartYear] = useState<number>(2000);
  const [endYear, setEndYear] = useState<number>(2026);
  const [yearStep, setYearStep] = useState<number>(1);
  const [columns, setColumns] = useState<number>(6);

  // Import JSON Option
  const [importedJsonProject, setImportedJsonProject] = useState<ProjectState | null>(null);
  const [jsonImportError, setJsonImportError] = useState<string | null>(null);
  const [jsonImportSuccessMsg, setJsonImportSuccessMsg] = useState<string | null>(null);

  // Step 2: Image Bank
  const [uploadedImages, setUploadedImages] = useState<ImageBankItem[]>([]);
  const [includePresetLogos, setIncludePresetLogos] = useState<boolean>(true);
  const [isDragging, setIsDragging] = useState(false);

  // Step 3: Template & Final Dimensions
  const [selectedCleanTemplateId, setSelectedCleanTemplateId] = useState<string>('clean_dark_poster_45');
  const [selectedPresetDimension, setSelectedPresetDimension] = useState<AspectRatioPreset>('4:5');
  const [customWidth, setCustomWidth] = useState<number>(1080);
  const [customHeight, setCustomHeight] = useState<number>(1350);
  const [selectedThemeColor, setSelectedThemeColor] = useState<{ color1: string; color2: string }>({
    color1: '#110931',
    color2: '#060312',
  });

  if (!isOpen) return null;

  // Process files: strip file extension e.g. "Flamengo.png" -> "Flamengo"
  const processFiles = (files: FileList | File[]) => {
    const newItems: ImageBankItem[] = [];
    const array = Array.from(files);

    array.forEach((file) => {
      // Remove extension and clean up
      const rawName = file.name.substring(0, file.name.lastIndexOf('.')) || file.name;
      // Convert "manchester_united" or "sao-paulo" to capitalized words
      const cleanName = rawName
        .replace(/[_-]+/g, ' ')
        .trim()
        .split(' ')
        .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
        .join(' ');

      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target?.result as string;
        const newItem: ImageBankItem = {
          id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: cleanName || 'Sem Nome',
          originalFilename: file.name,
          url,
          dateAdded: Date.now(),
        };

        setUploadedImages((prev) => [...prev, newItem]);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processFiles(e.dataTransfer.files);
    }
  };

  const handleFileInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      processFiles(e.target.files);
    }
  };

  const handleRemoveImage = (id: string) => {
    setUploadedImages((prev) => prev.filter((img) => img.id !== id));
  };

  const handleSelectDimensionPreset = (preset: AspectRatioPreset, width: number, height: number) => {
    setSelectedPresetDimension(preset);
    setCustomWidth(width);
    setCustomHeight(height);
  };

  const handleJsonFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const parsed = JSON.parse(event.target?.result as string) as ProjectState;
          if (parsed.canvas && parsed.grid && Array.isArray(parsed.cells)) {
            setImportedJsonProject(parsed);
            setProjectName(parsed.name || 'Projeto Importado');
            if (parsed.title?.subtitle) setSubtitle(parsed.title.subtitle);
            if (parsed.grid?.startYear) setStartYear(parsed.grid.startYear);
            if (parsed.grid?.endYear) setEndYear(parsed.grid.endYear);
            if (parsed.grid?.yearStep) setYearStep(parsed.grid.yearStep);
            if (parsed.grid?.columns) setColumns(parsed.grid.columns);
            if (parsed.canvas?.preset) setSelectedPresetDimension(parsed.canvas.preset);
            if (parsed.canvas?.width) setCustomWidth(parsed.canvas.width);
            if (parsed.canvas?.height) setCustomHeight(parsed.canvas.height);
            if (parsed.canvas?.backgroundGradient) {
              setSelectedThemeColor({
                color1: parsed.canvas.backgroundGradient.color1,
                color2: parsed.canvas.backgroundGradient.color2,
              });
            }
            if (Array.isArray(parsed.imageBank) && parsed.imageBank.length > 0) {
              setUploadedImages(parsed.imageBank);
            }
            if (parsed.folderId) {
              setSelectedFolderId(parsed.folderId);
            }
            setJsonImportError(null);
            setJsonImportSuccessMsg(`Arquivo "${file.name}" carregado com sucesso (${parsed.cells.length} anos, ${(parsed.imageBank || []).length} escudos)!`);
          } else {
            setJsonImportError('O arquivo JSON não possui o formato válido de um projeto do ChronoChamp.');
            setJsonImportSuccessMsg(null);
          }
        } catch {
          setJsonImportError('Erro ao decodificar o arquivo JSON. Certifique-se de que é um JSON válido.');
          setJsonImportSuccessMsg(null);
        }
      };
      reader.readAsText(file);
    }
  };

  const handleClearImportedJson = () => {
    setImportedJsonProject(null);
    setJsonImportError(null);
    setJsonImportSuccessMsg(null);
  };

  const handleCreateDirectlyFromJson = () => {
    if (!importedJsonProject) return;
    const finalProject: ProjectState = {
      ...importedJsonProject,
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: projectName.trim() || importedJsonProject.name || 'Projeto Importado',
      folderId: selectedFolderId || importedJsonProject.folderId || 'folder_geral',
      updatedAt: Date.now(),
      createdAt: Date.now(),
    };
    onFinishCreateProject(finalProject);
    onClose();
  };

  const handleFinalSubmit = () => {
    // If user imported a JSON project, use its full preserved state (cells, overrides, imageBank, etc)
    if (importedJsonProject) {
      handleCreateDirectlyFromJson();
      return;
    }

    // Determine combined image bank
    const finalImageBank: ImageBankItem[] = includePresetLogos
      ? [...uploadedImages, ...INITIAL_IMAGE_BANK.filter((presetImg) => !uploadedImages.some((u) => u.name.toLowerCase() === presetImg.name.toLowerCase()))]
      : uploadedImages;

    // Base template
    const templateDef = CLEAN_TEMPLATES.find((t) => t.id === selectedCleanTemplateId) || CLEAN_TEMPLATES[0];
    const baseProject = buildProjectFromCleanTemplate(templateDef);

    // Generate years cells
    const cells: YearCell[] = [];
    for (let y = startYear; y <= endYear; y += yearStep) {
      cells.push({
        id: `cell-${y}`,
        year: y,
        imageId: null,
      });
    }

    const newProject: ProjectState = {
      ...baseProject,
      id: `proj_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      name: projectName.trim() || 'Meu Projeto de Campeões',
      canvas: {
        ...baseProject.canvas,
        preset: selectedPresetDimension,
        width: customWidth,
        height: customHeight,
        backgroundGradient: {
          ...baseProject.canvas.backgroundGradient,
          color1: selectedThemeColor.color1,
          color2: selectedThemeColor.color2,
        },
      },
      title: {
        ...baseProject.title,
        text: projectName.toUpperCase(),
        subtitle: subtitle.toUpperCase(),
      },
      grid: {
        ...baseProject.grid,
        startYear,
        endYear,
        yearStep,
        columns,
      },
      cells,
      imageBank: finalImageBank,
      folderId: selectedFolderId || 'folder_geral',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    };

    onFinishCreateProject(newProject);
    onClose();
  };

  const totalYears = Math.floor((endYear - startYear) / yearStep) + 1;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-3xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Trophy className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Novo Projeto de Campeões</h3>
              <p className="text-xs text-neutral-400">
                Passo a passo intuitivo: Crie o projeto, adicione suas imagens e selecione o template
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

        {/* Wizard Steps Stepper Indicator */}
        <div className="px-6 py-3 border-b border-neutral-800/80 bg-neutral-950/70 flex items-center justify-between">
          <div className="flex items-center gap-2 md:gap-4 w-full">
            {/* Step 1 */}
            <div
              onClick={() => setCurrentStep(1)}
              className={`flex items-center gap-2 cursor-pointer transition-colors ${
                currentStep === 1 ? 'text-indigo-400 font-bold' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                  currentStep === 1
                    ? 'bg-indigo-600 text-white'
                    : currentStep > 1
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {currentStep > 1 ? <Check className="w-3.5 h-3.5" /> : '1'}
              </div>
              <span className="text-xs hidden sm:inline">1. Criar Projeto</span>
            </div>

            <div className="flex-1 h-[2px] bg-neutral-800 mx-1" />

            {/* Step 2 */}
            <div
              onClick={() => setCurrentStep(2)}
              className={`flex items-center gap-2 cursor-pointer transition-colors ${
                currentStep === 2 ? 'text-indigo-400 font-bold' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                  currentStep === 2
                    ? 'bg-indigo-600 text-white'
                    : currentStep > 2
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40'
                    : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                {currentStep > 2 ? <Check className="w-3.5 h-3.5" /> : '2'}
              </div>
              <span className="text-xs hidden sm:inline">2. Adicionar Imagens</span>
            </div>

            <div className="flex-1 h-[2px] bg-neutral-800 mx-1" />

            {/* Step 3 */}
            <div
              onClick={() => setCurrentStep(3)}
              className={`flex items-center gap-2 cursor-pointer transition-colors ${
                currentStep === 3 ? 'text-indigo-400 font-bold' : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              <div
                className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-mono font-bold ${
                  currentStep === 3
                    ? 'bg-indigo-600 text-white'
                    : 'bg-neutral-800 text-neutral-400'
                }`}
              >
                3
              </div>
              <span className="text-xs hidden sm:inline">3. Template & Dimensões</span>
            </div>
          </div>
        </div>

        {/* Wizard Step Body */}
        <div className="p-6 overflow-y-auto flex-1">
          {/* ================= STEP 1 ================= */}
          {currentStep === 1 && (
            <div className="space-y-6 animate-in fade-in duration-150">
              {/* Option to create from an existing exported JSON */}
              <div className="p-4 rounded-2xl bg-gradient-to-r from-indigo-950/60 via-neutral-900 to-indigo-950/40 border border-indigo-500/30 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-500/30 flex items-center justify-center text-indigo-400 shrink-0">
                      <FileCode className="w-5 h-5" />
                    </div>
                    <div>
                      <h5 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                        <span>Criar a partir de Projeto Exportado (.json)</span>
                        <span className="text-[10px] font-mono px-2 py-0.2 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                          Importação Rápida
                        </span>
                      </h5>
                      <p className="text-[11px] text-neutral-300 mt-0.5">
                        Já possui um backup ou projeto salvo anteriormente? Carregue o JSON para preencher automaticamente título, anos, campeões e imagens.
                      </p>
                    </div>
                  </div>

                  <label className="cursor-pointer shrink-0 px-3.5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-indigo-600/30 transition-all hover:scale-[1.02]">
                    <Download className="w-3.5 h-3.5 rotate-180" />
                    <span>Selecionar .json</span>
                    <input
                      type="file"
                      accept=".json,application/json"
                      className="hidden"
                      onChange={handleJsonFileUpload}
                    />
                  </label>
                </div>

                {jsonImportSuccessMsg && (
                  <div className="p-2.5 rounded-xl bg-emerald-950/80 border border-emerald-700 text-xs text-emerald-200 flex items-center justify-between gap-2 animate-in fade-in">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="w-4 h-4 text-emerald-400 shrink-0" />
                      <span>{jsonImportSuccessMsg}</span>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={handleCreateDirectlyFromJson}
                        className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-[11px] transition-colors"
                      >
                        Abrir Imediatamente
                      </button>
                      <button
                        type="button"
                        onClick={handleClearImportedJson}
                        className="p-1 text-emerald-400 hover:text-white"
                        title="Remover JSON importado"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                )}

                {jsonImportError && (
                  <div className="p-2.5 rounded-xl bg-rose-950/80 border border-rose-800 text-xs text-rose-200 flex items-center justify-between gap-2 animate-in fade-in">
                    <div className="flex items-center gap-2">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
                      <span>{jsonImportError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setJsonImportError(null)}
                      className="p-1 text-rose-400 hover:text-white"
                    >
                      ✕
                    </button>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-amber-400" />
                  <span>Identificação do Projeto e Período</span>
                </h4>
                <p className="text-xs text-neutral-400">
                  {importedJsonProject
                    ? 'Dados preenchidos a partir do seu arquivo JSON. Você pode editá-los ou prosseguir direto!'
                    : 'Dê um nome ao seu pôster e defina os anos que serão representados no grid.'}
                </p>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                    Nome do Torneio / Campeonato
                  </label>
                  <input
                    type="text"
                    value={projectName}
                    onChange={(e) => setProjectName(e.target.value)}
                    placeholder="Ex: UEFA Champions League, Brasileirão Série A, Copa do Brasil..."
                    className="w-full px-4 py-2.5 bg-neutral-800/80 border border-neutral-700 rounded-xl text-white font-medium text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                    Subtítulo do Pôster
                  </label>
                  <input
                    type="text"
                    value={subtitle}
                    onChange={(e) => setSubtitle(e.target.value)}
                    placeholder="Ex: HISTÓRIA DOS CAMPEÕES (1993 - 2026)"
                    className="w-full px-4 py-2.5 bg-neutral-800/80 border border-neutral-700 rounded-xl text-white font-medium text-sm focus:border-indigo-500 focus:outline-none"
                  />
                </div>

                {folders.length > 0 && (
                  <div>
                    <label className="text-xs font-semibold text-neutral-300 block mb-1.5">
                      Pasta de Destino na Nuvem do App
                    </label>
                    <select
                      value={selectedFolderId}
                      onChange={(e) => setSelectedFolderId(e.target.value)}
                      className="w-full px-4 py-2.5 bg-neutral-800/80 border border-neutral-700 rounded-xl text-white font-medium text-sm focus:border-indigo-500 focus:outline-none"
                    >
                      {folders.map((f) => (
                        <option key={f.id} value={f.id}>
                          📁 {f.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                {/* Years and Grid Period */}
                <div className="p-4 rounded-xl bg-neutral-800/40 border border-neutral-800 space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-neutral-300 uppercase tracking-wider">
                      Definição dos Anos
                    </span>
                    <span className="text-xs font-mono font-bold text-indigo-400 bg-indigo-950/70 border border-indigo-800/60 px-2.5 py-0.5 rounded-full">
                      Total: {totalYears} anos / edições
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <span className="text-[11px] text-neutral-400 block mb-1">Ano Inicial</span>
                      <input
                        type="number"
                        value={startYear}
                        onChange={(e) => setStartYear(parseInt(e.target.value) || 1990)}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white font-mono text-sm"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] text-neutral-400 block mb-1">Ano Final</span>
                      <input
                        type="number"
                        value={endYear}
                        onChange={(e) => setEndYear(parseInt(e.target.value) || 2026)}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white font-mono text-sm"
                      />
                    </div>

                    <div>
                      <span className="text-[11px] text-neutral-400 block mb-1">Salto de Anos</span>
                      <select
                        value={yearStep}
                        onChange={(e) => setYearStep(parseInt(e.target.value) || 1)}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white font-mono text-sm"
                      >
                        <option value={1}>1 em 1 ano (Anual)</option>
                        <option value={2}>2 em 2 anos</option>
                        <option value={4}>4 em 4 anos (Copas do Mundo)</option>
                      </select>
                    </div>

                    <div>
                      <span className="text-[11px] text-neutral-400 block mb-1">Colunas no Grid</span>
                      <select
                        value={columns}
                        onChange={(e) => setColumns(parseInt(e.target.value) || 6)}
                        className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-white font-mono text-sm"
                      >
                        {[2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15].map((c) => (
                          <option key={c} value={c}>{c} colunas {c >= 12 ? '(Compacto)' : ''}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ================= STEP 2 ================= */}
          {currentStep === 2 && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <ImageIcon className="w-4 h-4 text-cyan-400" />
                  <span>Banco de Imagens PNG dos Clubes / Campeões</span>
                </h4>
                <p className="text-xs text-neutral-400">
                  Insira seus arquivos de imagens PNG. O sistema extrai automaticamente o nome sem o “.png”!
                </p>
              </div>

              {/* Friendly Reminder Box */}
              <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-800/60 flex items-start gap-3">
                <Sparkles className="w-4 h-4 text-indigo-400 shrink-0 mt-0.5" />
                <p className="text-xs text-indigo-200 leading-relaxed">
                  <strong>Fique tranquilo:</strong> Você pode adicionar, editar ou trocar mais imagens a qualquer hora no menu <strong>“Banco de Imagens”</strong> no topo do editor!
                </p>
              </div>

              {/* Drag and Drop Upload Area */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all ${
                  isDragging
                    ? 'border-indigo-500 bg-indigo-500/10'
                    : 'border-neutral-700 bg-neutral-800/30 hover:border-neutral-600'
                }`}
              >
                <div className="w-12 h-12 rounded-xl bg-neutral-800 border border-neutral-700 flex items-center justify-center mx-auto text-neutral-400 mb-3">
                  <Upload className="w-6 h-6 text-indigo-400" />
                </div>
                <h5 className="text-sm font-bold text-white">
                  Arraste seus arquivos .PNG aqui
                </h5>
                <p className="text-xs text-neutral-400 mt-1">
                  Ou clique no botão abaixo para selecionar múltiplos arquivos do seu computador
                </p>

                <label className="mt-4 inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-semibold text-xs cursor-pointer shadow-md transition-all">
                  <Plus className="w-4 h-4" />
                  <span>Selecionar Imagens PNG</span>
                  <input
                    type="file"
                    multiple
                    accept="image/*,.png,.jpg,.jpeg,.svg,.webp"
                    className="hidden"
                    onChange={handleFileInputChange}
                  />
                </label>
              </div>

              {/* Option to also include popular system logos */}
              <div className="p-3.5 rounded-xl bg-neutral-800/40 border border-neutral-700/60 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-white block">
                    Incluir escudos clássicos do sistema
                  </span>
                  <span className="text-[11px] text-neutral-400">
                    Adiciona os principais escudos de exemplo (Premier League, etc.) ao seu banco para testes rápidos
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={includePresetLogos}
                  onChange={(e) => setIncludePresetLogos(e.target.checked)}
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 bg-neutral-800 border-neutral-700"
                />
              </div>

              {/* Uploaded images counter and preview */}
              {uploadedImages.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-neutral-300">
                      Imagens Adicionadas ({uploadedImages.length}):
                    </span>
                    <button
                      onClick={() => setUploadedImages([])}
                      className="text-rose-400 hover:text-rose-300 text-[11px]"
                    >
                      Remover todas
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto grid grid-cols-2 sm:grid-cols-3 gap-2 p-2 bg-neutral-950/60 rounded-xl border border-neutral-800">
                    {uploadedImages.map((img) => (
                      <div
                        key={img.id}
                        className="flex items-center gap-2 p-2 rounded-lg bg-neutral-800/70 border border-neutral-700/60 text-xs"
                      >
                        <img
                          src={img.url}
                          alt={img.name}
                          className="w-7 h-7 object-contain rounded bg-neutral-900 shrink-0 p-0.5"
                        />
                        <span className="font-medium text-neutral-200 truncate flex-1" title={img.name}>
                          {img.name}
                        </span>
                        <button
                          onClick={() => handleRemoveImage(img.id)}
                          className="text-neutral-500 hover:text-rose-400 p-0.5"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= STEP 3 ================= */}
          {currentStep === 3 && (
            <div className="space-y-6 animate-in fade-in duration-150">
              <div className="space-y-1">
                <h4 className="text-sm font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <Maximize2 className="w-4 h-4 text-emerald-400" />
                  <span>Escolha o Template & Dimensões Finais da Imagem</span>
                </h4>
                <p className="text-xs text-neutral-400">
                  Defina o modelo de pôster e a resolução final para impressão em alta qualidade.
                </p>
              </div>

              {/* PRIMARY EMPHASIS: FINAL IMAGE DIMENSIONS */}
              <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-700/60 space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold uppercase tracking-wider text-indigo-300 flex items-center gap-1.5">
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Dimensões da Imagem Final (Canvas)</span>
                  </label>
                  <span className="text-xs font-mono font-bold text-white bg-indigo-900/80 px-2.5 py-0.5 rounded-full border border-indigo-700">
                    {customWidth} × {customHeight} px
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {[
                    { id: '4:5', label: '4:5 Pôster (1080×1350)', w: 1080, h: 1350, desc: 'Padrão Quadro Vertical' },
                    { id: 'A4', label: 'A4 Print (2480×3508)', w: 2480, h: 3508, desc: 'Papel A4 em 300 DPI' },
                    { id: 'A3', label: 'A3 Print (3508×4960)', w: 3508, h: 4960, desc: 'Gráfica / Moldura A3' },
                    { id: '9:16', label: '9:16 Story (1080×1920)', w: 1080, h: 1920, desc: 'Vertical Celular' },
                    { id: '16:9', label: '16:9 Banner (1920×1080)', w: 1920, h: 1080, desc: 'Horizontal / TV' },
                    { id: '1:1', label: '1:1 Quadrado (1200×1200)', w: 1200, h: 1200, desc: 'Feed Clássico' },
                  ].map((dim) => (
                    <button
                      key={dim.id}
                      type="button"
                      onClick={() => handleSelectDimensionPreset(dim.id as AspectRatioPreset, dim.w, dim.h)}
                      className={`p-2.5 text-left rounded-xl border text-xs transition-all ${
                        selectedPresetDimension === dim.id
                          ? 'border-indigo-500 bg-indigo-600/20 text-white font-bold ring-1 ring-indigo-500'
                          : 'border-neutral-700 bg-neutral-800/40 text-neutral-300 hover:bg-neutral-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span>{dim.label}</span>
                        {selectedPresetDimension === dim.id && <Check className="w-3.5 h-3.5 text-indigo-400" />}
                      </div>
                      <span className="text-[10px] text-neutral-400 block mt-0.5">{dim.desc}</span>
                    </button>
                  ))}
                </div>

                {/* Custom dimensions inputs */}
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div>
                    <span className="text-[11px] text-neutral-400">Largura (px)</span>
                    <input
                      type="number"
                      value={customWidth}
                      onChange={(e) => {
                        setCustomWidth(parseInt(e.target.value) || 1080);
                        setSelectedPresetDimension('custom');
                      }}
                      className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-neutral-400">Altura (px)</span>
                    <input
                      type="number"
                      value={customHeight}
                      onChange={(e) => {
                        setCustomHeight(parseInt(e.target.value) || 1350);
                        setSelectedPresetDimension('custom');
                      }}
                      className="w-full mt-1 px-3 py-1.5 bg-neutral-900 border border-neutral-700 rounded-lg text-xs text-white font-mono"
                    />
                  </div>
                </div>
              </div>

              {/* Template Style Visual Cards */}
              <div className="space-y-3">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Estilo Visual do Template Virgem
                </label>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {CLEAN_TEMPLATES.map((tmpl) => {
                    const isSelected = selectedCleanTemplateId === tmpl.id;
                    return (
                      <div
                        key={tmpl.id}
                        onClick={() => {
                          setSelectedCleanTemplateId(tmpl.id);
                          setSelectedThemeColor({
                            color1: tmpl.bgGradient.color1,
                            color2: tmpl.bgGradient.color2,
                          });
                        }}
                        className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                          isSelected
                            ? 'border-indigo-500 bg-indigo-600/15 ring-1 ring-indigo-500/50'
                            : 'border-neutral-800 bg-neutral-800/40 hover:bg-neutral-800/80'
                        }`}
                      >
                        <div
                          className="w-12 h-12 rounded-lg border border-white/20 shrink-0 shadow-xs flex items-center justify-center"
                          style={{
                            background: `linear-gradient(135deg, ${tmpl.bgGradient.color1}, ${tmpl.bgGradient.color2})`,
                          }}
                        >
                          <Trophy className="w-5 h-5 text-white/70" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-bold text-white">{tmpl.name}</span>
                            {isSelected && <Check className="w-4 h-4 text-indigo-400" />}
                          </div>
                          <p className="text-[11px] text-neutral-400 mt-0.5 line-clamp-1">
                            {tmpl.tagline}
                          </p>
                          <span className="text-[10px] text-cyan-400 font-mono mt-1 block">
                            {tmpl.columns} colunas · {tmpl.category}
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Wizard Footer Navigation */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-900/90 flex items-center justify-between">
          {currentStep > 1 ? (
            <button
              onClick={() => setCurrentStep((s) => (s - 1) as 1 | 2 | 3)}
              className="px-4 py-2 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold hover:bg-neutral-800 flex items-center gap-1.5 transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Voltar</span>
            </button>
          ) : (
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
            >
              Cancelar
            </button>
          )}

          {currentStep < 3 ? (
            <button
              onClick={() => setCurrentStep((s) => (s + 1) as 1 | 2 | 3)}
              className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02]"
            >
              <span>{currentStep === 1 ? 'Avançar: Adicionar Imagens' : 'Avançar: Escolher Template'}</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          ) : (
            <button
              onClick={handleFinalSubmit}
              className="px-6 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-emerald-600/30 transition-all hover:scale-[1.02]"
            >
              <Check className="w-4 h-4" />
              <span>Criar Projeto & Abrir Diagramador</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
