import React, { useState } from 'react';
import {
  ProjectState,
  AspectRatioPreset,
  YearCell,
  ImageBankItem
} from '../types';
import {
  Layout,
  Grid,
  Type,
  Maximize,
  Sliders,
  Palette,
  Magnet,
  Image as ImageIcon,
  ChevronDown,
  ChevronRight,
  Shield,
  RotateCcw,
  Sparkles,
  AlignHorizontalDistributeCenter,
  MoveVertical,
  MoveHorizontal,
  Upload,
  Undo2,
  Redo2,
  Trash2,
  Copy,
  Maximize2
} from 'lucide-react';

interface SidebarControlsProps {
  project: ProjectState;
  onUpdateProject: (updater: (prev: ProjectState) => ProjectState) => void;
  selectedCellIds: string[];
  isTitleSelected: boolean;
  onOpenImagePicker: () => void;
  onOpenImageBankModal: () => void;
  onOpenTitleEditor: () => void;
  onResetSelectedToDefault: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

export const SidebarControls: React.FC<SidebarControlsProps> = ({
  project,
  onUpdateProject,
  selectedCellIds,
  isTitleSelected,
  onOpenImagePicker,
  onOpenImageBankModal,
  onOpenTitleEditor,
  onResetSelectedToDefault,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const [activeTab, setActiveTab] = useState<'grid' | 'canvas' | 'title' | 'cells' | 'selection'>('grid');

  // Change preset aspect ratios
  const handlePresetChange = (preset: AspectRatioPreset) => {
    let width = project.canvas.width;
    let height = project.canvas.height;

    switch (preset) {
      case '4:5':
        width = 1080;
        height = 1350;
        break;
      case '9:16':
        width = 1080;
        height = 1920;
        break;
      case '1:1':
        width = 1200;
        height = 1200;
        break;
      case '16:9':
        width = 1920;
        height = 1080;
        break;
      case 'A4':
        width = 2480;
        height = 3508;
        break;
      case 'A3':
        width = 3508;
        height = 4960;
        break;
      default:
        break;
    }

    onUpdateProject((prev) => ({
      ...prev,
      canvas: {
        ...prev.canvas,
        preset,
        width,
        height,
      },
    }));
  };

  // Re-generate cells when startYear, endYear or step changes
  const handleRangeChange = (startYear: number, endYear: number, yearStep: number) => {
    onUpdateProject((prev) => {
      const existingCellMap = new Map(prev.cells.map((c) => [c.year, c]));
      const newCells: YearCell[] = [];

      for (let y = startYear; y <= endYear; y += yearStep) {
        const existing = existingCellMap.get(y);
        if (existing) {
          newCells.push(existing);
        } else {
          newCells.push({
            id: `cell-${y}`,
            year: y,
            imageId: null,
          });
        }
      }

      return {
        ...prev,
        grid: {
          ...prev.grid,
          startYear,
          endYear,
          yearStep,
        },
        cells: newCells,
      };
    });
  };

  // Distribuição Inteligente: calcula automaticamente cellWidth, cellHeight, gapX, gapY e tipografia
  // para distribuir uniformemente de 1 até 15 colunas sem distorção e sem sobreposição involuntária!
  const handleSmartDistribution = () => {
    onUpdateProject((prev) => {
      const { columns } = prev.grid;
      const canvasW = prev.canvas.width;
      const totalCells = prev.cells.length;

      // Margem lateral segura (mínimo 20px, ~4% da largura)
      const marginH = Math.max(20, Math.round(canvasW * 0.04));
      const availableW = canvasW - 2 * marginH;

      // Espaço entre colunas (gapX) ajustado para caber até 15 itens
      let gapX = 14;
      if (columns >= 13) {
        gapX = 4;
      } else if (columns >= 10) {
        gapX = 6;
      } else if (columns >= 7) {
        gapX = 10;
      } else if (columns >= 5) {
        gapX = 14;
      } else {
        gapX = 18;
      }

      const totalGapsWidth = (columns - 1) * gapX;
      const cellWidth = Math.max(20, Math.floor((availableW - totalGapsWidth) / columns));

      // Altura proporcional (proporção 1.32x para acomodar escudo e ano)
      const cellHeight = Math.max(24, Math.round(cellWidth * 1.32));

      // Gap Y proporcional
      const gapY = Math.max(6, Math.round(gapX * 1.25));

      // Tamanho da fonte do ano calibrado com o tamanho da célula
      const yearFontSize = Math.max(7, Math.min(22, Math.round(cellWidth * 0.17)));

      // Centraliza perfeitamente a margem lateral
      const totalGridWidth = columns * cellWidth + (columns - 1) * gapX;
      const autoMarginH = Math.max(10, Math.floor((canvasW - totalGridWidth) / 2));

      return {
        ...prev,
        grid: {
          ...prev.grid,
          cellWidth,
          cellHeight,
          gapX,
          gapY,
          marginHorizontal: autoMarginH,
          yearFontSize,
        },
        // Reseta deslocamentos manuais individuais para alinhar todas as células ao grid perfeitamente distribuído
        cells: prev.cells.map((c) => ({
          ...c,
          override: c.override ? { ...c.override, xOffset: undefined, yOffset: undefined } : undefined,
        })),
        updatedAt: Date.now(),
      };
    });
  };

  // Equalizar Espaçamentos: mantém a largura da célula e calcula gapX e margem para dividir o espaço de forma igual
  const handleDistributeGapsEqually = () => {
    onUpdateProject((prev) => {
      const { columns, cellWidth, marginHorizontal } = prev.grid;
      const canvasW = prev.canvas.width;
      const totalCellsWidth = columns * cellWidth;

      if (columns <= 1) return prev;

      // Tenta distribuir o espaço restante entre as margens atuais
      const availableInner = canvasW - 2 * marginHorizontal - totalCellsWidth;
      let newGapX = Math.floor(availableInner / (columns - 1));
      let newMargin = marginHorizontal;

      // Se der negativo (sobreposição excessiva), recalcula dividindo todo o espaço do canvas
      if (newGapX < 0) {
        const remainingSpace = canvasW - totalCellsWidth;
        const equalPart = remainingSpace / (columns + 1);
        newMargin = Math.max(12, Math.floor(equalPart));
        newGapX = Math.floor((canvasW - 2 * newMargin - totalCellsWidth) / (columns - 1));
      }

      return {
        ...prev,
        grid: {
          ...prev.grid,
          gapX: Math.max(0, newGapX),
          marginHorizontal: Math.max(8, newMargin),
        },
        updatedAt: Date.now(),
      };
    });
  };

  const selectedCells = project.cells.filter((c) => selectedCellIds.includes(c.id));
  const primarySelectedCell = selectedCells[0];

  return (
    <div className="w-80 md:w-96 bg-neutral-900 border-l border-neutral-800 flex flex-col h-full overflow-hidden select-none">
      {/* Top Header with Quick Undo / Redo */}
      <div className="px-4 py-2 border-b border-neutral-800/80 bg-neutral-950/70 flex items-center justify-between">
        <span className="text-[11px] font-bold uppercase tracking-wider text-neutral-400">
          Inspetor de Propriedades
        </span>

        <div className="flex items-center gap-1">
          <button
            onClick={onUndo}
            disabled={!canUndo}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            title="Desfazer (Ctrl+Z)"
          >
            <Undo2 className="w-4 h-4" />
          </button>
          <button
            onClick={onRedo}
            disabled={!canRedo}
            className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
            title="Refazer (Ctrl+Y / Ctrl+Shift+Z)"
          >
            <Redo2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="flex border-b border-neutral-800 bg-neutral-900/90 overflow-x-auto scrollbar-none">
        <button
          onClick={() => setActiveTab('grid')}
          className={`flex-1 py-3 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'grid'
              ? 'border-indigo-500 text-white bg-indigo-500/10'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
          title="Grid & Anos"
        >
          <Grid className="w-4 h-4" />
          <span>Grid</span>
        </button>

        <button
          onClick={() => setActiveTab('canvas')}
          className={`flex-1 py-3 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'canvas'
              ? 'border-indigo-500 text-white bg-indigo-500/10'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
          title="Dimensões da Imagem Final & Fundo"
        >
          <Maximize className="w-4 h-4" />
          <span>Dimensões</span>
        </button>

        <button
          onClick={() => setActiveTab('title')}
          className={`flex-1 py-3 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'title'
              ? 'border-indigo-500 text-white bg-indigo-500/10'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
          title="Título & Header"
        >
          <Type className="w-4 h-4" />
          <span>Título</span>
        </button>

        <button
          onClick={() => setActiveTab('cells')}
          className={`flex-1 py-3 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
            activeTab === 'cells'
              ? 'border-indigo-500 text-white bg-indigo-500/10'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
          title="Células & Escudos"
        >
          <Sliders className="w-4 h-4" />
          <span>Células</span>
        </button>

        {selectedCellIds.length > 0 && (
          <button
            onClick={() => setActiveTab('selection')}
            className={`flex-1 py-3 px-2 text-xs font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors whitespace-nowrap ${
              activeTab === 'selection'
                ? 'border-amber-400 text-amber-300 bg-amber-500/10'
                : 'border-transparent text-amber-400 hover:text-amber-300'
            }`}
            title="Seleção Atual"
          >
            <Shield className="w-4 h-4" />
            <span>Item ({selectedCellIds.length})</span>
          </button>
        )}
      </div>

      {/* Main Tab Content */}
      <div className="flex-1 overflow-y-auto p-5 space-y-6">
        {/* ===================== TAB: GRID & ANOS ===================== */}
        {activeTab === 'grid' && (
          <div className="space-y-6">
            {/* Intervalo de Anos */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                <span>Período & Quantidade de Anos</span>
                <span className="text-indigo-400 font-mono text-[11px]">
                  {project.cells.length} anos
                </span>
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-400">Ano Inicial</span>
                  <input
                    type="number"
                    value={project.grid.startYear}
                    onChange={(e) =>
                      handleRangeChange(
                        parseInt(e.target.value) || 1990,
                        project.grid.endYear,
                        project.grid.yearStep
                      )
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Ano Final</span>
                  <input
                    type="number"
                    value={project.grid.endYear}
                    onChange={(e) =>
                      handleRangeChange(
                        project.grid.startYear,
                        parseInt(e.target.value) || 2026,
                        project.grid.yearStep
                      )
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <div className="flex justify-between text-[11px] text-neutral-400">
                  <span>Salto de Anos (Step)</span>
                  <span className="font-mono text-white">a cada {project.grid.yearStep} ano(s)</span>
                </div>
                <div className="grid grid-cols-3 gap-2 mt-1.5">
                  {[1, 2, 4].map((step) => (
                    <button
                      key={step}
                      onClick={() =>
                        handleRangeChange(
                          project.grid.startYear,
                          project.grid.endYear,
                          step
                        )
                      }
                      className={`py-1.5 text-xs font-semibold rounded-lg border transition-colors ${
                        project.grid.yearStep === step
                          ? 'bg-indigo-600 text-white border-indigo-500'
                          : 'bg-neutral-800 text-neutral-300 border-neutral-700 hover:bg-neutral-700'
                      }`}
                    >
                      {step === 1 ? 'Anual (1)' : step === 2 ? 'Bienal (2)' : 'Copa (4)'}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Linhas e Itens por Linha (Colunas até 15) */}
            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                <span>Disposição do Grid</span>
                <span className="text-neutral-500 font-mono text-[11px]">
                  {project.grid.columns} colunas × {Math.ceil(project.cells.length / project.grid.columns)} linhas
                </span>
              </label>

              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Itens por linha (Colunas: 1 a 15)</span>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      min="1"
                      max="15"
                      value={project.grid.columns}
                      onChange={(e) => {
                        const val = Math.min(15, Math.max(1, parseInt(e.target.value) || 1));
                        onUpdateProject((p) => ({
                          ...p,
                          grid: { ...p.grid, columns: val },
                        }));
                      }}
                      className="w-12 px-1.5 py-0.5 bg-neutral-800 border border-neutral-700 rounded text-center text-xs font-mono font-bold text-indigo-400 focus:outline-none focus:border-indigo-500"
                    />
                    <span className="text-neutral-500 text-[10px]">itens</span>
                  </div>
                </div>
                <input
                  type="range"
                  min="1"
                  max="15"
                  value={project.grid.columns}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      grid: { ...p.grid, columns: parseInt(e.target.value) },
                    }))
                  }
                  className="w-full accent-indigo-500 cursor-pointer"
                />
                <div className="flex justify-between text-[10px] text-neutral-500 font-mono mt-0.5">
                  <span>1</span>
                  <span>5</span>
                  <span>10</span>
                  <span>15 colunas</span>
                </div>
              </div>

              {/* Função: DISTRIBUIÇÃO INTELIGENTE (Distribuir de Maneira Igual) */}
              <div className="p-3.5 bg-indigo-950/40 rounded-xl border border-indigo-700/60 space-y-2.5">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-indigo-300 uppercase tracking-wider flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                    <span>Distribuição Inteligente</span>
                  </span>
                  <span className="text-[10px] font-mono text-cyan-300 bg-cyan-950/80 px-1.5 py-0.5 rounded border border-cyan-800/50">
                    Auto-Ajuste
                  </span>
                </div>

                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  Distribui perfeitamente até 15 itens por linha calculando a largura das células e espaçamentos ideais no pôster.
                </p>

                <div className="space-y-1.5 pt-1">
                  <button
                    onClick={handleSmartDistribution}
                    className="w-full py-2 px-3 text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg flex items-center justify-center gap-1.5 shadow-md shadow-indigo-600/30 transition-all hover:scale-[1.01]"
                    title="Ajusta proporcionalmente largura, altura e gaps para caber perfeitamente no pôster de forma igual"
                  >
                    <Sparkles className="w-3.5 h-3.5" />
                    <span>Distribuir de Maneira Igual</span>
                  </button>

                  <button
                    onClick={handleDistributeGapsEqually}
                    className="w-full py-1.5 px-3 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-lg border border-neutral-700 flex items-center justify-center gap-1.5 transition-colors"
                    title="Mantém a largura atual e divide o espaçamento disponível igualmente entre as colunas"
                  >
                    <AlignHorizontalDistributeCenter className="w-3.5 h-3.5 text-cyan-400" />
                    <span>Equalizar Espaçamentos (Gaps)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-400">Espaço Horizontal (Gap X)</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={project.grid.gapX}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, gapX: parseInt(e.target.value) || 0 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Espaço Vertical (Gap Y)</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={project.grid.gapY}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, gapY: parseInt(e.target.value) || 0 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Alinhamento e Margens */}
            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                <span>Alinhamento & Margens (Pixels)</span>
              </label>

              <div>
                <span className="text-[11px] text-neutral-400">Distância do Topo (px)</span>
                <input
                  type="number"
                  min="0"
                  max="800"
                  value={project.grid.marginTop}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      grid: { ...p.grid, marginTop: parseInt(e.target.value) || 0 },
                    }))
                  }
                  className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-400">Margem Lateral (px)</span>
                  <input
                    type="number"
                    min="0"
                    max="400"
                    value={project.grid.marginHorizontal}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, marginHorizontal: parseInt(e.target.value) || 0 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Distância do Chão (px)</span>
                  <input
                    type="number"
                    min="0"
                    max="400"
                    value={project.grid.marginBottom}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, marginBottom: parseInt(e.target.value) || 0 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>

              <button
                onClick={() => {
                  const { columns, cellWidth, gapX } = project.grid;
                  const totalGridWidth = columns * cellWidth + (columns - 1) * gapX;
                  const autoMargin = Math.max(20, Math.floor((project.canvas.width - totalGridWidth) / 2));
                  onUpdateProject((p) => ({
                    ...p,
                    grid: { ...p.grid, marginHorizontal: autoMargin },
                  }));
                }}
                className="w-full py-2 px-3 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-lg border border-neutral-700 flex items-center justify-center gap-1.5 transition-colors"
              >
                <AlignHorizontalDistributeCenter className="w-4 h-4 text-indigo-400" />
                <span>Centralizar Grid Horizontalmente</span>
              </button>

              {/* Centralizar Coluna/Linha de Baixo */}
              <div className="p-3 bg-neutral-950/80 rounded-xl border border-neutral-800 flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-white block">Centralizar Linha de Baixo</span>
                  <span className="text-[11px] text-neutral-400">
                    Centraliza os itens restantes da última linha no meio do pôster
                  </span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer shrink-0 ml-3">
                  <input
                    type="checkbox"
                    checked={project.grid.centerLastRow ?? true}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, centerLastRow: e.target.checked },
                      }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>
            </div>

            {/* Snap Magnético */}
            <div className="p-3.5 bg-neutral-950/60 rounded-xl border border-neutral-800/80 space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Magnet className="w-4 h-4 text-cyan-400" />
                  <span className="text-xs font-bold text-white">Snap Magnético</span>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={project.snapMagnetic}
                    onChange={(e) =>
                      onUpdateProject((p) => ({ ...p, snapMagnetic: e.target.checked }))
                    }
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-neutral-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-cyan-500"></div>
                </label>
              </div>
              <p className="text-[11px] text-neutral-400">
                Alinha elementos magneticamente ao centro e às bordas dos outros itens ao arrastar pela tela.
              </p>
            </div>
          </div>
        )}

        {/* ===================== TAB: DIMENSÕES & FUNDO ===================== */}
        {activeTab === 'canvas' && (
          <div className="space-y-6">
            {/* Destaque das Dimensões Atuais */}
            <div className="p-3.5 rounded-xl bg-indigo-950/40 border border-indigo-700/60 flex items-center justify-between">
              <div>
                <span className="text-[10px] font-bold text-indigo-300 uppercase tracking-wider block">
                  Dimensões Atuais da Imagem
                </span>
                <div className="text-base font-bold text-white font-mono mt-0.5">
                  {project.canvas.width} × {project.canvas.height} px
                </div>
              </div>
              <span className="text-xs font-mono font-bold text-indigo-300 bg-indigo-900/60 px-2 py-0.5 rounded border border-indigo-700/50">
                {project.canvas.preset}
              </span>
            </div>

            {/* Proporções Predefinidas */}
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-300 flex items-center gap-1.5">
                <Maximize className="w-3.5 h-3.5 text-indigo-400" />
                <span>Escolher Dimensões da Imagem Final</span>
              </label>

              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: '4:5', label: '4:5 Pôster (1080×1350)' },
                  { id: '9:16', label: '9:16 Story (1080×1920)' },
                  { id: '1:1', label: '1:1 Quadrado (1200×1200)' },
                  { id: '16:9', label: '16:9 Banner (1920×1080)' },
                  { id: 'A4', label: 'A4 Print (2480×3508)' },
                  { id: 'A3', label: 'A3 Print (3508×4960)' },
                ].map((item) => (
                  <button
                    key={item.id}
                    onClick={() => handlePresetChange(item.id as AspectRatioPreset)}
                    className={`p-2.5 text-left rounded-xl border text-xs font-medium transition-all ${
                      project.canvas.preset === item.id
                        ? 'border-indigo-500 bg-indigo-500/10 text-white'
                        : 'border-neutral-800 bg-neutral-800/40 text-neutral-300 hover:bg-neutral-800'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Largura & Altura Personalizadas */}
              <div className="grid grid-cols-2 gap-3 pt-2">
                <div>
                  <span className="text-[11px] text-neutral-400">Largura (px)</span>
                  <input
                    type="number"
                    value={project.canvas.width}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        canvas: {
                          ...p.canvas,
                          preset: 'custom',
                          width: parseInt(e.target.value) || 1080,
                        },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Altura (px)</span>
                  <input
                    type="number"
                    value={project.canvas.height}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        canvas: {
                          ...p.canvas,
                          preset: 'custom',
                          height: parseInt(e.target.value) || 1350,
                        },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Cor & Gradiente do Fundo */}
            <div className="space-y-4 pt-3 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Cor e Efeitos do Fundo
              </label>

              {/* Presets de Cores Esportivas */}
              <div className="flex items-center gap-2">
                {[
                  { color1: '#110931', color2: '#060312', name: 'Dark Purple' },
                  { color1: '#0f172a', color2: '#020617', name: 'Navy Slate' },
                  { color1: '#002B49', color2: '#001428', name: 'Deep Ocean' },
                  { color1: '#18181b', color2: '#09090b', name: 'Pitch Black' },
                  { color1: '#831843', color2: '#500724', name: 'Championship Crimson' },
                  { color1: '#064e3b', color2: '#022c22', name: 'Emerald Stadium' },
                ].map((item, i) => (
                  <button
                    key={i}
                    onClick={() =>
                      onUpdateProject((p) => ({
                        ...p,
                        canvas: {
                          ...p.canvas,
                          backgroundGradient: {
                            ...p.canvas.backgroundGradient,
                            enabled: true,
                            color1: item.color1,
                            color2: item.color2,
                          },
                        },
                      }))
                    }
                    style={{ background: `linear-gradient(135deg, ${item.color1}, ${item.color2})` }}
                    className="w-8 h-8 rounded-lg border border-white/20 hover:scale-110 transition-transform shadow-xs"
                    title={item.name}
                  />
                ))}
              </div>

              <div className="flex items-center justify-between">
                <span className="text-xs text-neutral-300">Usar Gradiente</span>
                <input
                  type="checkbox"
                  checked={project.canvas.backgroundGradient.enabled}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      canvas: {
                        ...p.canvas,
                        backgroundGradient: {
                          ...p.canvas.backgroundGradient,
                          enabled: e.target.checked,
                        },
                      },
                    }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 bg-neutral-800 border-neutral-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-400">Cor 1 (Superior)</span>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      value={project.canvas.backgroundGradient.color1}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          canvas: {
                            ...p.canvas,
                            backgroundGradient: {
                              ...p.canvas.backgroundGradient,
                              color1: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-8 h-8 rounded border border-neutral-700 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={project.canvas.backgroundGradient.color1}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          canvas: {
                            ...p.canvas,
                            backgroundGradient: {
                              ...p.canvas.backgroundGradient,
                              color1: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full px-2 py-1 text-xs bg-neutral-800 border border-neutral-700 rounded text-white font-mono"
                    />
                  </div>
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Cor 2 (Inferior)</span>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      value={project.canvas.backgroundGradient.color2}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          canvas: {
                            ...p.canvas,
                            backgroundGradient: {
                              ...p.canvas.backgroundGradient,
                              color2: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-8 h-8 rounded border border-neutral-700 bg-transparent cursor-pointer"
                    />
                    <input
                      type="text"
                      value={project.canvas.backgroundGradient.color2}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          canvas: {
                            ...p.canvas,
                            backgroundGradient: {
                              ...p.canvas.backgroundGradient,
                              color2: e.target.value,
                            },
                          },
                        }))
                      }
                      className="w-full px-2 py-1 text-xs bg-neutral-800 border border-neutral-700 rounded text-white font-mono"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Imagem de Fundo (Upload) */}
            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400 flex items-center justify-between">
                <span>Anexar Imagem de Fundo</span>
              </label>

              <div className="flex items-center gap-2">
                <input
                  type="file"
                  id="bg-file-upload"
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      const reader = new FileReader();
                      reader.onload = (ev) => {
                        onUpdateProject((p) => ({
                          ...p,
                          canvas: {
                            ...p.canvas,
                            backgroundImage: {
                              url: ev.target?.result as string,
                              opacity: 0.25,
                              blur: 2,
                              fit: 'cover',
                            },
                          },
                        }));
                      };
                      reader.readAsDataURL(file);
                    }
                  }}
                />
                <label
                  htmlFor="bg-file-upload"
                  className="w-full py-2 px-3 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-lg border border-neutral-700 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Upload className="w-4 h-4 text-indigo-400" />
                  <span>{project.canvas.backgroundImage?.url ? 'Trocar Imagem de Fundo' : 'Carregar Imagem de Fundo'}</span>
                </label>

                {project.canvas.backgroundImage?.url && (
                  <button
                    onClick={() =>
                      onUpdateProject((p) => ({
                        ...p,
                        canvas: { ...p.canvas, backgroundImage: undefined },
                      }))
                    }
                    className="p-2 text-rose-400 hover:text-rose-300 hover:bg-rose-500/10 rounded-lg transition-colors"
                    title="Remover fundo"
                  >
                    ×
                  </button>
                )}
              </div>
            </div>

            {/* Faixa Superior */}
            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Faixa de Topo (Marca / TV)
                </span>
                <input
                  type="checkbox"
                  checked={project.canvas.headerBanner?.enabled}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      canvas: {
                        ...p.canvas,
                        headerBanner: {
                          enabled: e.target.checked,
                          text: p.canvas.headerBanner?.text || 'CHAMPIONS ARCHIVE',
                          textColor: p.canvas.headerBanner?.textColor || '#94a3b8',
                          backgroundColor: p.canvas.headerBanner?.backgroundColor || 'transparent',
                          height: 38,
                        },
                      },
                    }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 bg-neutral-800 border-neutral-700"
                />
              </div>

              {project.canvas.headerBanner?.enabled && (
                <input
                  type="text"
                  value={project.canvas.headerBanner.text}
                  onChange={(e) =>
                    onUpdateProject((p) => ({
                      ...p,
                      canvas: {
                        ...p.canvas,
                        headerBanner: {
                          ...p.canvas.headerBanner!,
                          text: e.target.value,
                        },
                      },
                    }))
                  }
                  className="w-full px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-xs text-white"
                  placeholder="Ex: ESPN | PREMIER LEAGUE"
                />
              )}
            </div>
          </div>
        )}

        {/* ===================== TAB: TÍTULO & IDENTIDADE ===================== */}
        {activeTab === 'title' && (
          <div className="space-y-5">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Exibir Título no Pôster
              </label>
              <input
                type="checkbox"
                checked={project.title.enabled}
                onChange={(e) =>
                  onUpdateProject((p) => ({
                    ...p,
                    title: { ...p.title, enabled: e.target.checked },
                  }))
                }
                className="rounded text-indigo-600 focus:ring-indigo-500 w-4 h-4 bg-neutral-800 border-neutral-700"
              />
            </div>

            {project.title.enabled && (
              <>
                {/* Dedicated Editor Trigger */}
                <button
                  onClick={onOpenTitleEditor}
                  className="w-full py-2.5 px-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-2 shadow-md transition-colors"
                >
                  <Type className="w-4 h-4" />
                  <span>Abrir Editor Completo de Título</span>
                </button>

                <div>
                  <span className="text-[11px] text-neutral-400">Título Principal (Linha 1)</span>
                  <input
                    type="text"
                    value={project.title.text}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        title: { ...p.title, text: e.target.value },
                      }))
                    }
                    className="w-full mt-1 px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-semibold"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Subtítulo (Linha 2)</span>
                  <input
                    type="text"
                    value={project.title.subtitle}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        title: { ...p.title, subtitle: e.target.value },
                      }))
                    }
                    className="w-full mt-1 px-3 py-2 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-1">
                  <div>
                    <span className="text-[11px] text-neutral-400">Tamanho ({project.title.fontSize}px)</span>
                    <input
                      type="range"
                      min="24"
                      max="96"
                      value={project.title.fontSize}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          title: { ...p.title, fontSize: parseInt(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-500 mt-1"
                    />
                  </div>

                  <div>
                    <span className="text-[11px] text-neutral-400">Subtítulo ({project.title.subtitleFontSize}px)</span>
                    <input
                      type="range"
                      min="16"
                      max="72"
                      value={project.title.subtitleFontSize}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          title: { ...p.title, subtitleFontSize: parseInt(e.target.value) },
                        }))
                      }
                      className="w-full accent-indigo-500 mt-1"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <span className="text-[11px] text-neutral-400">Posição Topo Y</span>
                    <input
                      type="number"
                      value={project.title.yOffset}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          title: { ...p.title, yOffset: parseInt(e.target.value) || 0 },
                        }))
                      }
                      className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                    />
                  </div>

                  <div>
                    <span className="text-[11px] text-neutral-400">Deslocamento X</span>
                    <input
                      type="number"
                      value={project.title.xOffset}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          title: { ...p.title, xOffset: parseInt(e.target.value) || 0 },
                        }))
                      }
                      className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                    />
                  </div>
                </div>

                <button
                  onClick={() =>
                    onUpdateProject((p) => ({
                      ...p,
                      title: { ...p.title, xOffset: 0 },
                    }))
                  }
                  className="w-full py-1.5 text-xs text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-lg border border-neutral-700 transition-colors"
                >
                  Recentralizar Título no Meio
                </button>
              </>
            )}
          </div>
        )}

        {/* ===================== TAB: CÉLULAS & ESCUDOS ===================== */}
        {activeTab === 'cells' && (
          <div className="space-y-6">
            <div className="space-y-3">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Dimensões das Células
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-400">Largura (px)</span>
                  <input
                    type="number"
                    min="40"
                    max="400"
                    value={project.grid.cellWidth}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, cellWidth: parseInt(e.target.value) || 120 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Altura (px)</span>
                  <input
                    type="number"
                    min="40"
                    max="400"
                    value={project.grid.cellHeight}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, cellHeight: parseInt(e.target.value) || 120 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Escala do Escudo/Logo ({project.grid.imageScale}%)
              </label>

              <input
                type="range"
                min="30"
                max="100"
                value={project.grid.imageScale}
                onChange={(e) =>
                  onUpdateProject((p) => ({
                    ...p,
                    grid: { ...p.grid, imageScale: parseInt(e.target.value) },
                  }))
                }
                className="w-full accent-indigo-500"
              />
            </div>

            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Bordas e Fundo da Caixa
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-400">Arredondamento</span>
                  <input
                    type="number"
                    min="0"
                    max="60"
                    value={project.grid.cellBorderRadius}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, cellBorderRadius: parseInt(e.target.value) || 0 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Espessura Borda</span>
                  <input
                    type="number"
                    min="0"
                    max="10"
                    step="0.5"
                    value={project.grid.cellBorderWidth}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, cellBorderWidth: parseFloat(e.target.value) || 0 },
                      }))
                    }
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-3 pt-3 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Texto do Ano
              </label>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-neutral-400">Tamanho ({project.grid.yearFontSize}px)</span>
                  <input
                    type="range"
                    min="10"
                    max="48"
                    value={project.grid.yearFontSize}
                    onChange={(e) =>
                      onUpdateProject((p) => ({
                        ...p,
                        grid: { ...p.grid, yearFontSize: parseInt(e.target.value) },
                      }))
                    }
                    className="w-full accent-indigo-500 mt-1"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Cor do Ano</span>
                  <div className="flex items-center gap-2 mt-1">
                    <input
                      type="color"
                      value={project.grid.yearColor}
                      onChange={(e) =>
                        onUpdateProject((p) => ({
                          ...p,
                          grid: { ...p.grid, yearColor: e.target.value },
                        }))
                      }
                      className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer"
                    />
                    <span className="font-mono text-xs text-neutral-300">{project.grid.yearColor}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ===================== TAB: SELEÇÃO ATUAL ===================== */}
        {activeTab === 'selection' && selectedCellIds.length > 0 && (
          <div className="space-y-5">
            <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-xl">
              <span className="text-xs font-bold text-amber-300 uppercase tracking-wider block mb-1">
                {selectedCellIds.length === 1 ? `Ano ${primarySelectedCell?.year}` : `${selectedCellIds.length} Itens Selecionados`}
              </span>
              <p className="text-[11px] text-neutral-300">
                Personalize ou reverta individualmente os elementos selecionados para o padrão do grid.
              </p>
            </div>

            {/* Ação: Colocar elemento no padrão! */}
            <button
              onClick={onResetSelectedToDefault}
              className="w-full py-2.5 px-4 text-xs font-bold text-neutral-100 bg-neutral-800 hover:bg-neutral-700 hover:text-white rounded-xl border border-neutral-700 flex items-center justify-center gap-2 transition-all shadow-sm"
              title="Restaura a posição, cor, tamanho e escala deste elemento para o padrão exato do grid"
            >
              <RotateCcw className="w-4 h-4 text-cyan-400" />
              <span>Colocar no Padrão do Grid</span>
            </button>

            {/* Ação Primária: Trocar Campeão */}
            <button
              onClick={onOpenImagePicker}
              className="w-full py-2.5 px-4 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 rounded-xl shadow-md flex items-center justify-center gap-2 transition-colors"
            >
              <ImageIcon className="w-4 h-4" />
              <span>Trocar Campeão (Lista Alfabética)</span>
            </button>

            {/* Limpar escudo / Deixar vago */}
            <button
              onClick={() => {
                onUpdateProject((prev) => ({
                  ...prev,
                  cells: prev.cells.map((c) =>
                    selectedCellIds.includes(c.id)
                      ? { ...c, imageId: null, championName: undefined, customImageUrl: undefined }
                      : c
                  ),
                }));
              }}
              className="w-full py-2 px-3 text-xs font-medium text-rose-300 hover:text-rose-200 bg-rose-500/10 hover:bg-rose-500/20 rounded-xl border border-rose-500/20 flex items-center justify-center gap-1.5 transition-colors"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Remover Escudo (Placeholder Vazio)</span>
            </button>

            {/* Rótulo do Ano Personalizado */}
            {selectedCellIds.length === 1 && primarySelectedCell && (
              <div className="space-y-3 pt-2 border-t border-neutral-800">
                <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                  Rótulo do Ano Personalizado
                </label>
                <input
                  type="text"
                  value={primarySelectedCell.override?.yearText !== undefined ? primarySelectedCell.override.yearText : primarySelectedCell.year}
                  onChange={(e) => {
                    const text = e.target.value;
                    onUpdateProject((p) => ({
                      ...p,
                      cells: p.cells.map((c) =>
                        c.id === primarySelectedCell.id
                          ? { ...c, override: { ...c.override, yearText: text } }
                          : c
                      ),
                    }));
                  }}
                  className="w-full px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  placeholder="Ex: 1993 ou 92-93 ou 2020*"
                />
              </div>
            )}

            {/* Cor de Destaque */}
            <div className="space-y-3 pt-2 border-t border-neutral-800">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Cor Específica do Texto
              </label>

              <div className="flex items-center gap-2">
                {[
                  { color: '#ffffff', label: 'Branco' },
                  { color: '#fbbf24', label: 'Dourado' },
                  { color: '#38bdf8', label: 'Ciano' },
                  { color: '#f43f5e', label: 'Vermelho' },
                  { color: '#4ade80', label: 'Verde' },
                ].map((c) => (
                  <button
                    key={c.color}
                    onClick={() => {
                      onUpdateProject((p) => ({
                        ...p,
                        cells: p.cells.map((cell) =>
                          selectedCellIds.includes(cell.id)
                            ? { ...cell, override: { ...cell.override, yearColor: c.color } }
                            : cell
                        ),
                      }));
                    }}
                    style={{ backgroundColor: c.color }}
                    className="w-7 h-7 rounded-lg border border-white/20 hover:scale-110 transition-transform"
                    title={c.label}
                  />
                ))}
              </div>
            </div>

            {/* Deslocamento X e Y individual */}
            {selectedCellIds.length === 1 && primarySelectedCell && (
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-neutral-800">
                <div>
                  <span className="text-[11px] text-neutral-400">Deslocamento X (px)</span>
                  <input
                    type="number"
                    value={primarySelectedCell.override?.xOffset || 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      onUpdateProject((p) => ({
                        ...p,
                        cells: p.cells.map((c) =>
                          c.id === primarySelectedCell.id
                            ? { ...c, override: { ...c.override, xOffset: val } }
                            : c
                        ),
                      }));
                    }}
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>

                <div>
                  <span className="text-[11px] text-neutral-400">Deslocamento Y (px)</span>
                  <input
                    type="number"
                    value={primarySelectedCell.override?.yOffset || 0}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      onUpdateProject((p) => ({
                        ...p,
                        cells: p.cells.map((c) =>
                          c.id === primarySelectedCell.id
                            ? { ...c, override: { ...c.override, yOffset: val } }
                            : c
                        ),
                      }));
                    }}
                    className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Bottom Sticky Action: Manage Image Bank */}
      <div className="p-4 border-t border-neutral-800 bg-neutral-950/80 flex items-center justify-between">
        <button
          onClick={onOpenImageBankModal}
          className="w-full py-2.5 px-3 text-xs font-semibold bg-neutral-800 hover:bg-neutral-700 text-neutral-200 hover:text-white rounded-xl border border-neutral-700 flex items-center justify-center gap-2 transition-colors"
        >
          <ImageIcon className="w-4 h-4 text-indigo-400" />
          <span>Banco de Imagens ({project.imageBank.length} .PNG)</span>
        </button>
      </div>
    </div>
  );
};
