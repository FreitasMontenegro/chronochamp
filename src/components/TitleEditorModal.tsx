import React, { useState } from 'react';
import { TitleConfig } from '../types';
import {
  Type,
  X,
  AlignCenter,
  AlignLeft,
  AlignRight,
  Sparkles,
  Move,
  Layers,
  Palette,
  Maximize2
} from 'lucide-react';

interface TitleEditorModalProps {
  isOpen: boolean;
  onClose: () => void;
  titleConfig: TitleConfig;
  onUpdateTitle: (updates: Partial<TitleConfig>) => void;
}

export const TitleEditorModal: React.FC<TitleEditorModalProps> = ({
  isOpen,
  onClose,
  titleConfig,
  onUpdateTitle,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Editor Avançado de Título</h3>
              <p className="text-xs text-neutral-400">
                Personalize textos, fontes atléticas, subtítulo, sombras e alinhamento em tempo real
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

        {/* Live Preview Bar */}
        <div className="p-6 border-b border-neutral-800 bg-neutral-950/70 text-center overflow-hidden">
          <span className="text-[10px] font-mono uppercase tracking-widest text-neutral-500 block mb-2">
            Pré-visualização Instantânea
          </span>
          <div
            style={{
              fontFamily: titleConfig.fontFamily,
              color: titleConfig.color,
              textAlign: titleConfig.textAlign,
              textShadow: titleConfig.textShadow
                ? `0 ${titleConfig.shadowBlur / 2}px ${titleConfig.shadowBlur}px ${titleConfig.shadowColor}`
                : 'none',
              letterSpacing: `${titleConfig.letterSpacing}px`,
              lineHeight: titleConfig.lineHeight,
            }}
            className="font-black uppercase tracking-tight py-2 px-4 rounded-xl bg-neutral-900/60 border border-neutral-800/80"
          >
            <div style={{ fontSize: `${Math.min(titleConfig.fontSize, 36)}px` }}>
              {titleConfig.text || 'TÍTULO DO CAMPEONATO'}
            </div>
            {titleConfig.subtitle && (
              <div
                style={{
                  fontSize: `${Math.min(titleConfig.subtitleFontSize, 24)}px`,
                  color: titleConfig.subtitleColor || titleConfig.color,
                }}
                className="mt-0.5 opacity-90"
              >
                {titleConfig.subtitle}
              </div>
            )}
          </div>
        </div>

        {/* Controls Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Main Title & Subtitle Inputs */}
          <div className="space-y-3">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Texto do Título Principal (Linha 1)
              </label>
              <input
                type="text"
                value={titleConfig.text}
                onChange={(e) => onUpdateTitle({ text: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 bg-neutral-800 border border-neutral-700 rounded-xl text-sm font-semibold text-white focus:outline-none focus:border-indigo-500"
                placeholder="Ex: TODOS OS CAMPEÕES INGLESES"
              />
            </div>

            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Texto do Subtítulo (Linha 2)
              </label>
              <input
                type="text"
                value={titleConfig.subtitle}
                onChange={(e) => onUpdateTitle({ subtitle: e.target.value })}
                className="w-full mt-1 px-3.5 py-2 bg-neutral-800 border border-neutral-700 rounded-xl text-sm text-white focus:outline-none focus:border-indigo-500"
                placeholder="Ex: DA ERA PREMIER LEAGUE"
              />
            </div>
          </div>

          {/* Typography Choice */}
          <div className="space-y-3 pt-2 border-t border-neutral-800">
            <div>
              <label className="text-xs font-bold uppercase tracking-wider text-neutral-400">
                Família Tipográfica
              </label>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 mt-1.5">
                {[
                  { id: 'Anton', label: 'Anton', sample: 'ATLÉTICO' },
                  { id: 'Bebas Neue', label: 'Bebas Neue', sample: 'CLÁSSICO' },
                  { id: 'Oswald', label: 'Oswald', sample: 'CONDENSADO' },
                  { id: 'Teko', label: 'Teko', sample: 'IMPACTO' },
                  { id: 'Montserrat', label: 'Montserrat', sample: 'MODERNO' },
                  { id: 'Space Grotesk', label: 'Space Grotesk', sample: 'EDITORIAL' },
                ].map((f) => (
                  <button
                    key={f.id}
                    onClick={() => onUpdateTitle({ fontFamily: f.id })}
                    style={{ fontFamily: f.id }}
                    className={`p-2.5 rounded-xl border text-center transition-all ${
                      titleConfig.fontFamily === f.id
                        ? 'border-indigo-500 bg-indigo-500/15 text-white shadow-xs'
                        : 'border-neutral-800 bg-neutral-800/40 text-neutral-300 hover:bg-neutral-800 hover:text-white'
                    }`}
                  >
                    <div className="text-sm font-bold truncate">{f.label}</div>
                    <div className="text-[10px] text-neutral-400 tracking-wider mt-0.5">{f.sample}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Font Sizes & Alignment */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Tamanho Título</span>
                  <span className="font-mono text-indigo-400 font-bold">{titleConfig.fontSize}px</span>
                </div>
                <input
                  type="range"
                  min="24"
                  max="96"
                  value={titleConfig.fontSize}
                  onChange={(e) => onUpdateTitle({ fontSize: parseInt(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Tamanho Subtítulo</span>
                  <span className="font-mono text-indigo-400 font-bold">{titleConfig.subtitleFontSize}px</span>
                </div>
                <input
                  type="range"
                  min="16"
                  max="72"
                  value={titleConfig.subtitleFontSize}
                  onChange={(e) => onUpdateTitle({ subtitleFontSize: parseInt(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>
            </div>

            {/* Letter spacing & Line height */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Espaçamento Letras</span>
                  <span className="font-mono">{titleConfig.letterSpacing}px</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="8"
                  step="0.5"
                  value={titleConfig.letterSpacing}
                  onChange={(e) => onUpdateTitle({ letterSpacing: parseFloat(e.target.value) })}
                  className="w-full accent-indigo-500"
                />
              </div>

              <div>
                <div className="flex justify-between text-xs text-neutral-300 mb-1">
                  <span>Alinhamento de Texto</span>
                </div>
                <div className="flex items-center gap-1 bg-neutral-800 p-1 rounded-lg border border-neutral-700">
                  <button
                    onClick={() => onUpdateTitle({ textAlign: 'left' })}
                    className={`flex-1 py-1 flex items-center justify-center rounded transition-colors ${
                      titleConfig.textAlign === 'left' ? 'bg-indigo-600 text-white' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <AlignLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onUpdateTitle({ textAlign: 'center' })}
                    className={`flex-1 py-1 flex items-center justify-center rounded transition-colors ${
                      titleConfig.textAlign === 'center' ? 'bg-indigo-600 text-white' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <AlignCenter className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => onUpdateTitle({ textAlign: 'right' })}
                    className={`flex-1 py-1 flex items-center justify-center rounded transition-colors ${
                      titleConfig.textAlign === 'right' ? 'bg-indigo-600 text-white' : 'text-neutral-400 hover:text-white'
                    }`}
                  >
                    <AlignRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            {/* Colors */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div>
                <span className="text-[11px] text-neutral-400">Cor do Título</span>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={titleConfig.color}
                    onChange={(e) => onUpdateTitle({ color: e.target.value })}
                    className="w-8 h-8 rounded border border-neutral-700 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={titleConfig.color}
                    onChange={(e) => onUpdateTitle({ color: e.target.value })}
                    className="w-full px-2 py-1 text-xs bg-neutral-800 border border-neutral-700 rounded text-white font-mono"
                  />
                </div>
              </div>

              <div>
                <span className="text-[11px] text-neutral-400">Cor do Subtítulo</span>
                <div className="flex items-center gap-2 mt-1">
                  <input
                    type="color"
                    value={titleConfig.subtitleColor || titleConfig.color}
                    onChange={(e) => onUpdateTitle({ subtitleColor: e.target.value })}
                    className="w-8 h-8 rounded border border-neutral-700 bg-transparent cursor-pointer"
                  />
                  <input
                    type="text"
                    value={titleConfig.subtitleColor || titleConfig.color}
                    onChange={(e) => onUpdateTitle({ subtitleColor: e.target.value })}
                    className="w-full px-2 py-1 text-xs bg-neutral-800 border border-neutral-700 rounded text-white font-mono"
                  />
                </div>
              </div>
            </div>

            {/* Position Y & X Reset */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div>
                <span className="text-[11px] text-neutral-400">Posição Topo (px)</span>
                <input
                  type="number"
                  value={titleConfig.yOffset}
                  onChange={(e) => onUpdateTitle({ yOffset: parseInt(e.target.value) || 0 })}
                  className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                />
              </div>

              <div>
                <span className="text-[11px] text-neutral-400">Deslocamento X (px)</span>
                <input
                  type="number"
                  value={titleConfig.xOffset}
                  onChange={(e) => onUpdateTitle({ xOffset: parseInt(e.target.value) || 0 })}
                  className="w-full mt-1 px-3 py-1.5 bg-neutral-800 border border-neutral-700 rounded-lg text-sm text-white font-mono"
                />
              </div>
            </div>

            <button
              onClick={() => onUpdateTitle({ xOffset: 0 })}
              className="w-full py-2 px-3 text-xs text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-xl border border-neutral-700 transition-colors"
            >
              Recentralizar Título no Meio da Página
            </button>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex items-center justify-between">
          <span className="text-xs text-neutral-400">
            Você também pode arrastar o título diretamente pela tela.
          </span>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors"
          >
            Pronto
          </button>
        </div>
      </div>
    </div>
  );
};
