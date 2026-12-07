import React, { useState, useMemo, useRef, useEffect } from 'react';
import { Search, Plus, Shield, Check, X, Trash2, AlertCircle } from 'lucide-react';
import { ImageBankItem } from '../types';

interface AlphabeticalImagePickerProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectImage: (image: ImageBankItem | null) => void;
  imageBank: ImageBankItem[];
  selectedCount: number;
  selectionTitle: string;
  currentImageId?: string | null;
  onUploadNew: () => void;
  onDeleteImageFromBank?: (id: string) => void;
}

export const AlphabeticalImagePicker: React.FC<AlphabeticalImagePickerProps> = ({
  isOpen,
  onClose,
  onSelectImage,
  imageBank,
  selectedCount,
  selectionTitle,
  currentImageId,
  onUploadNew,
  onDeleteImageFromBank,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setSearchTerm('');
      setConfirmDeleteId(null);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Sort images alphabetically A-Z by clean name
  const sortedImages = useMemo(() => {
    return [...imageBank].sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  }, [imageBank]);

  // Filter based on search query
  const filteredImages = useMemo(() => {
    if (!searchTerm.trim()) return sortedImages;
    const q = searchTerm.toLowerCase();
    return sortedImages.filter((img) => img.name.toLowerCase().includes(q));
  }, [sortedImages, searchTerm]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-lg bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div>
            <h3 className="text-base font-semibold text-white flex items-center gap-2">
              <Shield className="w-5 h-5 text-indigo-400" />
              <span>Selecionar Campeão ({selectionTitle})</span>
            </h3>
            <p className="text-xs text-neutral-400 mt-0.5">
              {selectedCount > 1
                ? `Aplicando a ${selectedCount} anos selecionados simultaneamente`
                : 'Selecione uma imagem da lista em ordem alfabética'}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
            title="Fechar (Esc)"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar & Fast Actions */}
        <div className="p-4 border-b border-neutral-800/80 bg-neutral-950/40 flex items-center gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
            <input
              ref={inputRef}
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Buscar campeão pelo nome (ex: Arsenal, City)..."
              className="w-full pl-10 pr-4 py-2 text-sm bg-neutral-800/90 border border-neutral-700 rounded-xl text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 transition-all"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400 hover:text-white text-xs"
              >
                Limpar
              </button>
            )}
          </div>
          <button
            onClick={onUploadNew}
            className="px-3 py-2 text-xs font-semibold text-neutral-200 bg-neutral-800 hover:bg-neutral-700 hover:text-white border border-neutral-700 rounded-xl flex items-center gap-1.5 transition-colors whitespace-nowrap"
            title="Adicionar novas imagens PNG ao banco"
          >
            <Plus className="w-4 h-4 text-indigo-400" />
            <span>Upload PNG</span>
          </button>
        </div>

        {/* Action: Clear / Placeholder */}
        <div className="px-4 py-2 border-b border-neutral-800/40 bg-neutral-900/30 flex items-center justify-between">
          <button
            onClick={() => {
              onSelectImage(null);
              onClose();
            }}
            className="text-xs font-medium text-amber-400 hover:text-amber-300 flex items-center gap-1.5 px-2.5 py-1 rounded-lg hover:bg-amber-500/10 transition-colors"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Remover campeão (deixar este ano vazio)</span>
          </button>
          <span className="text-xs text-neutral-500 font-mono">
            {filteredImages.length} {filteredImages.length === 1 ? 'time' : 'times'}
          </span>
        </div>

        {/* Alphabetical List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-1.5">
          {filteredImages.length === 0 ? (
            <div className="py-12 text-center text-neutral-400">
              <Shield className="w-10 h-10 mx-auto text-neutral-600 mb-2 opacity-50" />
              <p className="text-sm font-medium">Nenhum campeão encontrado com "{searchTerm}"</p>
              <p className="text-xs text-neutral-500 mt-1">
                Tente outro termo ou faça upload de novas imagens PNG.
              </p>
              <button
                onClick={onUploadNew}
                className="mt-4 px-4 py-1.5 text-xs font-medium text-indigo-400 hover:text-indigo-300 bg-indigo-950/40 border border-indigo-800/50 rounded-lg inline-flex items-center gap-1.5 transition-colors"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Fazer upload de PNG</span>
              </button>
            </div>
          ) : (
            filteredImages.map((item) => {
              const isCurrent = currentImageId === item.id;
              const isConfirmingDelete = confirmDeleteId === item.id;

              return (
                <div
                  key={item.id}
                  onClick={() => {
                    if (!isConfirmingDelete) {
                      onSelectImage(item);
                      onClose();
                    }
                  }}
                  className={`group flex items-center justify-between p-2.5 rounded-xl cursor-pointer transition-all ${
                    isCurrent
                      ? 'bg-indigo-600/20 border border-indigo-500/50 text-white'
                      : 'hover:bg-neutral-800/70 border border-transparent text-neutral-200 hover:text-white'
                  }`}
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    {/* Thumbnail preview */}
                    <div className="w-11 h-11 rounded-lg bg-neutral-950/80 border border-neutral-700/60 p-1 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform overflow-hidden shadow-xs">
                      <img
                        src={item.url}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-contain filter drop-shadow-xs"
                      />
                    </div>

                    {/* Name - strictly displayed without file extension! */}
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate tracking-tight text-neutral-100 group-hover:text-white">
                        {item.name}
                      </div>
                      <div className="text-xs text-neutral-400 flex items-center gap-2 mt-0.5">
                        <span className="font-mono text-[11px] text-neutral-500 truncate max-w-[200px]">
                          {item.originalFilename}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3" onClick={(e) => e.stopPropagation()}>
                    {/* Inline Delete Confirmation */}
                    {isConfirmingDelete ? (
                      <div className="flex items-center gap-1.5 animate-in fade-in">
                        <span className="text-[11px] text-rose-300 font-bold">Excluir?</span>
                        <button
                          type="button"
                          onClick={() => {
                            if (onDeleteImageFromBank) {
                              onDeleteImageFromBank(item.id);
                            }
                            setConfirmDeleteId(null);
                          }}
                          className="px-2 py-0.5 text-[11px] font-bold bg-rose-600 hover:bg-rose-500 text-white rounded transition-colors"
                        >
                          Sim
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(null)}
                          className="px-2 py-0.5 text-[11px] bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded transition-colors"
                        >
                          Não
                        </button>
                      </div>
                    ) : (
                      <>
                        {isCurrent && (
                          <span className="px-2 py-0.5 text-[11px] font-medium text-indigo-300 bg-indigo-950/60 border border-indigo-700/50 rounded-md flex items-center gap-1">
                            <Check className="w-3 h-3" />
                            Atual
                          </span>
                        )}

                        {onDeleteImageFromBank && (
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="opacity-0 group-hover:opacity-100 p-1.5 text-neutral-500 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-all"
                            title="Excluir este time do projeto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}

                        <button
                          type="button"
                          onClick={() => {
                            onSelectImage(item);
                            onClose();
                          }}
                          className="opacity-0 group-hover:opacity-100 px-3 py-1 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg shadow-sm transition-opacity"
                        >
                          Escolher
                        </button>
                      </>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info */}
        <div className="p-3 border-t border-neutral-800 bg-neutral-950/60 flex items-center justify-between text-xs text-neutral-400">
          <span>Dica: Pressione Esc para fechar sem alterar</span>
          <button
            onClick={onClose}
            className="px-3 py-1 text-xs font-medium text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-lg transition-colors"
          >
            Cancelar
          </button>
        </div>
      </div>
    </div>
  );
};
