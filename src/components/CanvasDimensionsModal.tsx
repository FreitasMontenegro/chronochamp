import React, { useState } from 'react';
import {
  Maximize2,
  X,
  Check,
  Smartphone,
  Tv,
  Square,
  FileText,
  Printer,
  Sparkles,
  ArrowRightLeft,
  Info
} from 'lucide-react';
import { AspectRatioPreset, CanvasConfig } from '../types';

interface CanvasDimensionsModalProps {
  isOpen: boolean;
  onClose: () => void;
  canvasConfig: CanvasConfig;
  onApplyDimensions: (dimensions: { preset: AspectRatioPreset; width: number; height: number }) => void;
}

interface DimensionPresetOption {
  id: AspectRatioPreset;
  title: string;
  width: number;
  height: number;
  icon: React.ReactNode;
  ratioLabel: string;
  description: string;
  recommendedFor: string;
  printSizeCm?: string;
}

const PRESET_OPTIONS: DimensionPresetOption[] = [
  {
    id: '4:5',
    title: 'Pôster Vertical (4:5)',
    width: 1080,
    height: 1350,
    icon: <FileText className="w-5 h-5 text-indigo-400" />,
    ratioLabel: '4:5',
    description: 'Proporção áurea para pôsteres esportivos de parede e feed do Instagram.',
    recommendedFor: 'Pôsteres e Redes Sociais',
  },
  {
    id: 'A4',
    title: 'Papel A4 Print (300 DPI)',
    width: 2480,
    height: 3508,
    icon: <Printer className="w-5 h-5 text-emerald-400" />,
    ratioLabel: '1:1.41',
    description: 'Padrão internacional A4 pronto para impressão gráfica em altíssima resolução.',
    recommendedFor: 'Impressão Gráfica A4',
    printSizeCm: '21,0 × 29,7 cm',
  },
  {
    id: 'A3',
    title: 'Papel A3 Print (300 DPI)',
    width: 3508,
    height: 4960,
    icon: <Printer className="w-5 h-5 text-cyan-400" />,
    ratioLabel: '1:1.41',
    description: 'Padrão A3 para quadros grandes de moldura de parede com nitidez máxima.',
    recommendedFor: 'Quadros & Gráfica A3',
    printSizeCm: '29,7 × 42,0 cm',
  },
  {
    id: '9:16',
    title: 'Vertical Story / Reels (9:16)',
    width: 1080,
    height: 1920,
    icon: <Smartphone className="w-5 h-5 text-purple-400" />,
    ratioLabel: '9:16',
    description: 'Formato vertical total para celulares, Stories do Instagram e TikTok.',
    recommendedFor: 'Stories e Celular',
  },
  {
    id: '16:9',
    title: 'Widescreen Banner (16:9)',
    width: 1920,
    height: 1080,
    icon: <Tv className="w-5 h-5 text-amber-400" />,
    ratioLabel: '16:9',
    description: 'Formato horizontal panorâmico para TVs, monitores e banners de topo.',
    recommendedFor: 'TV & Telas Horizontais',
  },
  {
    id: '1:1',
    title: 'Feed Quadrado (1:1)',
    width: 1200,
    height: 1200,
    icon: <Square className="w-5 h-5 text-rose-400" />,
    ratioLabel: '1:1',
    description: 'Formato quadrado equilibrado para posts clássicos de redes sociais.',
    recommendedFor: 'Feed Quadrado',
  },
];

export const CanvasDimensionsModal: React.FC<CanvasDimensionsModalProps> = ({
  isOpen,
  onClose,
  canvasConfig,
  onApplyDimensions,
}) => {
  const [selectedPreset, setSelectedPreset] = useState<AspectRatioPreset>(canvasConfig.preset || '4:5');
  const [customWidth, setCustomWidth] = useState<number>(canvasConfig.width || 1080);
  const [customHeight, setCustomHeight] = useState<number>(canvasConfig.height || 1350);

  if (!isOpen) return null;

  const handleSelectPreset = (preset: DimensionPresetOption) => {
    setSelectedPreset(preset.id);
    setCustomWidth(preset.width);
    setCustomHeight(preset.height);
  };

  const handleInvertOrientation = () => {
    const tempW = customWidth;
    setCustomWidth(customHeight);
    setCustomHeight(tempW);
    setSelectedPreset('custom');
  };

  const handleConfirm = () => {
    onApplyDimensions({
      preset: selectedPreset,
      width: Math.max(300, customWidth),
      height: Math.max(300, customHeight),
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-2xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Maximize2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Dimensões da Imagem Final</h3>
              <p className="text-xs text-neutral-400">
                Escolha o tamanho do canvas para impressão em alta qualidade ou publicação digital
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

        {/* Content */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* Current Selection summary box */}
          <div className="p-4 rounded-xl bg-indigo-950/40 border border-indigo-800/60 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-lg bg-indigo-600/20 border border-indigo-500/40 flex items-center justify-center text-indigo-300 font-mono font-bold text-xs">
                {customWidth > customHeight ? 'PAIS' : 'RETR'}
              </div>
              <div>
                <span className="text-xs text-indigo-300 font-semibold uppercase tracking-wider">
                  Dimensões Atuais Selecionadas
                </span>
                <div className="text-lg font-bold text-white font-mono flex items-center gap-2">
                  <span>{customWidth} × {customHeight} px</span>
                  <span className="text-xs font-normal text-indigo-300 bg-indigo-900/60 px-2 py-0.5 rounded-full border border-indigo-700/50">
                    {selectedPreset}
                  </span>
                </div>
              </div>
            </div>

            <button
              onClick={handleInvertOrientation}
              className="px-3 py-1.5 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-xs font-semibold text-neutral-200 border border-neutral-700 flex items-center gap-1.5 transition-colors"
              title="Inverter orientação (Largura ⇄ Altura)"
            >
              <ArrowRightLeft className="w-3.5 h-3.5 text-cyan-400" />
              <span>Inverter</span>
            </button>
          </div>

          {/* Formats Grid */}
          <div className="space-y-3">
            <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
              Formatos e Padrões Populares
            </label>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {PRESET_OPTIONS.map((opt) => {
                const isSelected = selectedPreset === opt.id;
                return (
                  <div
                    key={opt.id}
                    onClick={() => handleSelectPreset(opt)}
                    className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-start gap-3 ${
                      isSelected
                        ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/50'
                        : 'bg-neutral-800/40 border-neutral-700/60 hover:bg-neutral-800/80 text-neutral-300'
                    }`}
                  >
                    <div className="p-2 rounded-lg bg-neutral-900/80 border border-neutral-700/60 shrink-0 mt-0.5">
                      {opt.icon}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{opt.title}</span>
                        {isSelected && <Check className="w-4 h-4 text-indigo-400" />}
                      </div>
                      <div className="text-[11px] font-mono text-cyan-300 mt-0.5">
                        {opt.width} × {opt.height} px {opt.printSizeCm && `(${opt.printSizeCm})`}
                      </div>
                      <p className="text-[11px] text-neutral-400 mt-1 line-clamp-1">
                        {opt.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Custom Width and Height Inputs */}
          <div className="p-4 rounded-xl bg-neutral-800/50 border border-neutral-700/70 space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-300">
                Ajuste Fino de Largura e Altura (Pixels)
              </label>
              <span className="text-[11px] text-neutral-400">
                Personalizado
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-xs text-neutral-400 block mb-1">Largura (Largura da Imagem em px)</span>
                <div className="relative">
                  <input
                    type="number"
                    min="300"
                    max="10000"
                    step="10"
                    value={customWidth}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      setCustomWidth(val);
                      setSelectedPreset('custom');
                    }}
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-sm text-white font-mono focus:border-indigo-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2 text-xs text-neutral-500 font-mono">px</span>
                </div>
              </div>

              <div>
                <span className="text-xs text-neutral-400 block mb-1">Altura (Altura da Imagem em px)</span>
                <div className="relative">
                  <input
                    type="number"
                    min="300"
                    max="10000"
                    step="10"
                    value={customHeight}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 0;
                      setCustomHeight(val);
                      setSelectedPreset('custom');
                    }}
                    className="w-full px-3 py-2 bg-neutral-900 border border-neutral-700 rounded-lg text-sm text-white font-mono focus:border-indigo-500 focus:outline-none"
                  />
                  <span className="absolute right-3 top-2 text-xs text-neutral-500 font-mono">px</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1 text-[11px] text-neutral-400">
              <Info className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span>
                Para impressão gráfica de alta qualidade, recomendamos resoluções acima de 2000px na maior dimensão.
              </span>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-900/90 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-xl text-neutral-400 hover:text-white text-xs font-semibold hover:bg-neutral-800 transition-colors"
          >
            Cancelar
          </button>

          <button
            onClick={handleConfirm}
            className="px-6 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-indigo-600/30 transition-all hover:scale-[1.02]"
          >
            <Check className="w-4 h-4" />
            <span>Aplicar Dimensões ao Pôster</span>
          </button>
        </div>
      </div>
    </div>
  );
};
