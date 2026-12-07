import React, { useState } from 'react';
import { FileText, Download, Image as ImageIcon, Sparkles, X, Check, Loader2, Code2, Save, Maximize2, FileSpreadsheet } from 'lucide-react';
import { ProjectState } from '../types';
import { exportToPdf, exportToPng, exportToSvg, exportProjectJson } from '../utils/exportUtils';
import { exportProjectToCsv } from '../utils/csvUtils';
import confetti from 'canvas-confetti';

interface ExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  project: ProjectState;
  onOpenCanvasDimensions?: () => void;
}

export const ExportModal: React.FC<ExportModalProps> = ({
  isOpen,
  onClose,
  project,
  onOpenCanvasDimensions,
}) => {
  const [selectedFormat, setSelectedFormat] = useState<'pdf' | 'svg' | 'png-4x' | 'png-2x' | 'csv' | 'json'>('pdf');
  const [isExporting, setIsExporting] = useState(false);
  const [exportStatus, setExportStatus] = useState('');
  const [progress, setProgress] = useState(0);

  if (!isOpen) return null;

  const handleExport = async () => {
    const canvasElement = document.getElementById('canvas-board');
    if (!canvasElement && selectedFormat !== 'json' && selectedFormat !== 'csv') {
      setExportStatus('Aguarde: o layout do canvas ainda está carregando no editor.');
      return;
    }

    setIsExporting(true);
    setProgress(10);
    setExportStatus('Iniciando processamento...');

    try {
      if (selectedFormat === 'pdf') {
        // Predefined in PDF as requested!
        await exportToPdf(canvasElement!, project, (status, pct) => {
          setExportStatus(status);
          setProgress(pct);
        });
      } else if (selectedFormat === 'svg') {
        await exportToSvg(canvasElement!, project, (status, pct) => {
          setExportStatus(status);
          setProgress(pct);
        });
      } else if (selectedFormat === 'png-4x') {
        await exportToPng(canvasElement!, project, 4, (status, pct) => {
          setExportStatus(status);
          setProgress(pct);
        });
      } else if (selectedFormat === 'png-2x') {
        await exportToPng(canvasElement!, project, 2, (status, pct) => {
          setExportStatus(status);
          setProgress(pct);
        });
      } else if (selectedFormat === 'csv') {
        exportProjectToCsv(project);
        setProgress(100);
        setExportStatus('Planilha .CSV exportada com sucesso!');
      } else if (selectedFormat === 'json') {
        exportProjectJson(project);
        setProgress(100);
        setExportStatus('Projeto JSON salvo!');
      }

      confetti({
        particleCount: 50,
        spread: 60,
        origin: { y: 0.7 },
      });

      setTimeout(() => {
        setIsExporting(false);
        onClose();
      }, 1200);
    } catch (err) {
      console.error('Erro ao exportar:', err);
      setExportStatus('Ocorreu um erro ao exportar. Tente novamente.');
      setIsExporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <Download className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white tracking-tight">Exportar Pôster</h3>
              <p className="text-xs text-neutral-400">
                Resolução máxima e formatos vetoriais para impressão gráfica profissional
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            disabled={isExporting}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Dimensões da Imagem Final Banner */}
        <div className="mx-6 mt-4 p-3 rounded-xl bg-indigo-950/40 border border-indigo-700/60 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Maximize2 className="w-4 h-4 text-indigo-400" />
            <div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-indigo-300 block">
                Dimensões da Imagem Final
              </span>
              <span className="text-xs font-mono font-bold text-white">
                {project.canvas.width} × {project.canvas.height} px ({project.canvas.preset})
              </span>
            </div>
          </div>
          {onOpenCanvasDimensions && (
            <button
              onClick={() => {
                onClose();
                onOpenCanvasDimensions();
              }}
              className="text-xs text-indigo-400 hover:text-white font-semibold underline underline-offset-2 transition-colors"
            >
              Alterar Dimensões
            </button>
          )}
        </div>

        {/* Options List */}
        <div className="p-6 space-y-3">
          {/* Predefined PDF (Recommended) */}
          <div
            onClick={() => setSelectedFormat('pdf')}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5 ${
              selectedFormat === 'pdf'
                ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/50'
                : 'bg-neutral-800/40 border-neutral-700/60 hover:bg-neutral-800 text-neutral-300'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center shrink-0 mt-0.5">
              <FileText className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">Documento PDF (Predefinido)</span>
                <span className="text-[10px] font-bold text-indigo-300 bg-indigo-950/70 border border-indigo-800 px-2 py-0.5 rounded-full">
                  Recomendado p/ Impressão
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Gera um PDF em escala real ({project.canvas.width}×{project.canvas.height}pt) pronto para envio à gráfica ou impressão caseira.
              </p>
            </div>
            <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${selectedFormat === 'pdf' ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-neutral-600'}`}>
              {selectedFormat === 'pdf' && <Check className="w-3 h-3 stroke-[3]" />}
            </div>
          </div>

          {/* SVG Vector */}
          <div
            onClick={() => setSelectedFormat('svg')}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5 ${
              selectedFormat === 'svg'
                ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/50'
                : 'bg-neutral-800/40 border-neutral-700/60 hover:bg-neutral-800 text-neutral-300'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 flex items-center justify-center shrink-0 mt-0.5">
              <Code2 className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">SVG Vetorial</span>
                <span className="text-[10px] font-bold text-neutral-300 bg-neutral-800 px-2 py-0.5 rounded-full">
                  Resolução Infinita
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Formato vetorial 100% editável para Illustrator, CorelDraw, Figma e plotters de grande porte.
              </p>
            </div>
            <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${selectedFormat === 'svg' ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-neutral-600'}`}>
              {selectedFormat === 'svg' && <Check className="w-3 h-3 stroke-[3]" />}
            </div>
          </div>

          {/* PNG 4x High DPI */}
          <div
            onClick={() => setSelectedFormat('png-4x')}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5 ${
              selectedFormat === 'png-4x'
                ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/50'
                : 'bg-neutral-800/40 border-neutral-700/60 hover:bg-neutral-800 text-neutral-300'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0 mt-0.5">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">PNG Ultra HD (4x Print Quality)</span>
                <span className="text-[10px] font-mono text-neutral-400">
                  {project.canvas.width * 4}×{project.canvas.height * 4}px
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Imagem rasterizada em 4K/8K com nitidez cristalina para quadros e molduras.
              </p>
            </div>
            <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${selectedFormat === 'png-4x' ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-neutral-600'}`}>
              {selectedFormat === 'png-4x' && <Check className="w-3 h-3 stroke-[3]" />}
            </div>
          </div>

          {/* PNG 2x Web */}
          <div
            onClick={() => setSelectedFormat('png-2x')}
            className={`p-4 rounded-xl border cursor-pointer transition-all flex items-start gap-3.5 ${
              selectedFormat === 'png-2x'
                ? 'bg-indigo-600/15 border-indigo-500 ring-1 ring-indigo-500/50'
                : 'bg-neutral-800/40 border-neutral-700/60 hover:bg-neutral-800 text-neutral-300'
            }`}
          >
            <div className="w-10 h-10 rounded-lg bg-cyan-500/10 border border-cyan-500/20 text-cyan-400 flex items-center justify-center shrink-0 mt-0.5">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-white">PNG Redes Sociais (2x HD)</span>
                <span className="text-[10px] font-mono text-neutral-400">
                  {project.canvas.width * 2}×{project.canvas.height * 2}px
                </span>
              </div>
              <p className="text-xs text-neutral-400 mt-1">
                Tamanho otimizado para postar no Instagram, Twitter/X, WhatsApp e web.
              </p>
            </div>
            <div className={`w-5 h-5 rounded-full border flex items-center justify-center shrink-0 mt-1 ${selectedFormat === 'png-2x' ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-neutral-600'}`}>
              {selectedFormat === 'png-2x' && <Check className="w-3 h-3 stroke-[3]" />}
            </div>
          </div>

          {/* Planilha .CSV */}
          <div
            onClick={() => setSelectedFormat('csv')}
            className={`p-3.5 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
              selectedFormat === 'csv'
                ? 'bg-emerald-600/15 border-emerald-500 ring-1 ring-emerald-500/50'
                : 'bg-neutral-800/40 border-neutral-700/60 hover:bg-neutral-800 text-neutral-300'
            }`}
          >
            <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-4 h-4" />
            </div>
            <div className="flex-1 min-w-0 text-xs">
              <div className="flex items-center gap-2">
                <span className="font-bold text-white">Planilha de Campeões (.CSV)</span>
                <span className="text-[10px] font-bold text-emerald-300 bg-emerald-950/70 border border-emerald-800 px-2 py-0.2 rounded-full">
                  Excel / Sheets
                </span>
              </div>
              <span className="text-neutral-400 block mt-0.5">Lista tabulada com todos os anos e campeões vencedores</span>
            </div>
            <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${selectedFormat === 'csv' ? 'border-emerald-500 bg-emerald-600 text-white' : 'border-neutral-600'}`}>
              {selectedFormat === 'csv' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </div>
          </div>

          {/* Backup JSON */}
          <div
            onClick={() => setSelectedFormat('json')}
            className={`p-3 rounded-xl border cursor-pointer transition-all flex items-center gap-3 ${
              selectedFormat === 'json'
                ? 'bg-indigo-600/15 border-indigo-500'
                : 'bg-neutral-800/20 border-neutral-800 hover:bg-neutral-800/40 text-neutral-400'
            }`}
          >
            <Save className="w-4 h-4 text-neutral-400 shrink-0" />
            <div className="flex-1 text-xs">
              <span className="font-semibold text-neutral-200">Salvar Arquivo de Projeto (.JSON)</span>
              <span className="text-neutral-500 block">Permite carregar e continuar editando depois</span>
            </div>
            <div className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${selectedFormat === 'json' ? 'border-indigo-500 bg-indigo-600 text-white' : 'border-neutral-600'}`}>
              {selectedFormat === 'json' && <Check className="w-2.5 h-2.5 stroke-[3]" />}
            </div>
          </div>
        </div>

        {/* Progress feedback if exporting */}
        {isExporting && (
          <div className="px-6 py-3 bg-neutral-950/90 border-t border-neutral-800 space-y-2">
            <div className="flex items-center justify-between text-xs text-neutral-300">
              <span className="flex items-center gap-2">
                <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                {exportStatus}
              </span>
              <span className="font-mono">{progress}%</span>
            </div>
            <div className="w-full bg-neutral-800 h-1.5 rounded-full overflow-hidden">
              <div
                className="bg-indigo-500 h-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            disabled={isExporting}
            className="px-4 py-2 text-xs font-medium text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={handleExport}
            disabled={isExporting}
            className="px-6 py-2.5 text-xs font-bold text-white bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 rounded-xl shadow-md flex items-center gap-2 transition-all"
          >
            {isExporting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Exportando...</span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>Baixar {selectedFormat.toUpperCase()}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
