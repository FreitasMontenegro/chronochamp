import React, { useState, useRef, useMemo } from 'react';
import {
  Upload,
  Trash2,
  Edit2,
  Check,
  X,
  Search,
  Image as ImageIcon,
  Sparkles,
  Shield,
  CheckSquare,
  Square,
  AlertTriangle,
  Layers,
  Filter
} from 'lucide-react';
import { ImageBankItem, YearCell } from '../types';

interface ImageBankModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageBank: ImageBankItem[];
  cells?: YearCell[];
  onAddImages: (newItems: ImageBankItem[]) => void;
  onUpdateImage: (id: string, updatedName: string) => void;
  onDeleteImage: (id: string) => void;
  onDeleteMultipleImages?: (ids: string[]) => void;
}

export function cleanImageFileName(rawFilename: string): string {
  // Strip extensions like .png, .jpg, .jpeg, .webp, .svg
  let name = rawFilename.replace(/\.[^/.]+$/, '');
  // Replace underscores or hyphens with spaces
  name = name.replace(/[_-]+/g, ' ').trim();
  // Capitalize nicely if lowercase
  if (name.length > 0) {
    name = name
      .split(' ')
      .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  }
  return name || 'Campeão Sem Nome';
}

export const ImageBankModal: React.FC<ImageBankModalProps> = ({
  isOpen,
  onClose,
  imageBank,
  cells = [],
  onAddImages,
  onUpdateImage,
  onDeleteImage,
  onDeleteMultipleImages,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterUsage, setFilterUsage] = useState<'all' | 'used' | 'unused'>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editNameValue, setEditNameValue] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [confirmBatchDelete, setConfirmBatchDelete] = useState(false);
  const [confirmUnusedDelete, setConfirmUnusedDelete] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Compute map of which years each image is assigned to
  const usageMap = useMemo(() => {
    const map = new Map<string, (string | number)[]>();
    imageBank.forEach((img) => map.set(img.id, []));

    cells.forEach((cell) => {
      let matchedId = cell.imageId;
      if (!matchedId) {
        // Fallback match by url or name
        const found = imageBank.find(
          (img) => img.url === cell.customImageUrl || (cell.championName && img.name.toLowerCase() === cell.championName.toLowerCase())
        );
        if (found) matchedId = found.id;
      }
      if (matchedId && map.has(matchedId)) {
        map.get(matchedId)!.push(cell.year);
      }
    });

    return map;
  }, [imageBank, cells]);

  const unusedCount = useMemo(() => {
    let count = 0;
    imageBank.forEach((img) => {
      const years = usageMap.get(img.id) || [];
      if (years.length === 0) count++;
    });
    return count;
  }, [imageBank, usageMap]);

  if (!isOpen) return null;

  const handleFiles = (files: FileList | null) => {
    if (!files || files.length === 0) return;

    const itemsToAdd: ImageBankItem[] = [];
    const validFiles = Array.from(files).filter((file) => file.type.startsWith('image/'));

    if (validFiles.length === 0) return;

    let processed = 0;
    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const url = e.target?.result as string;
        const cleanName = cleanImageFileName(file.name);
        const id = 'img_' + Math.random().toString(36).substring(2, 9) + '_' + Date.now();

        itemsToAdd.push({
          id,
          name: cleanName,
          originalFilename: file.name,
          url,
          dateAdded: Date.now(),
        });

        processed++;
        if (processed === validFiles.length) {
          onAddImages(itemsToAdd);
        }
      };
      reader.readAsDataURL(file);
    });
  };

  const startEditing = (item: ImageBankItem) => {
    setEditingId(item.id);
    setEditNameValue(item.name);
  };

  const saveEditing = (id: string) => {
    if (editNameValue.trim()) {
      onUpdateImage(id, editNameValue.trim());
    }
    setEditingId(null);
  };

  const toggleSelect = (id: string) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleSelectAll = () => {
    if (selectedIds.size === filteredItems.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(filteredItems.map((img) => img.id)));
    }
  };

  const handleExecuteSingleDelete = (id: string) => {
    onDeleteImage(id);
    setConfirmDeleteId(null);
    setSelectedIds((prev) => {
      const next = new Set(prev);
      next.delete(id);
      return next;
    });
  };

  const handleExecuteBatchDelete = () => {
    const ids = Array.from(selectedIds);
    if (ids.length === 0) return;

    if (onDeleteMultipleImages) {
      onDeleteMultipleImages(ids);
    } else {
      ids.forEach((id) => onDeleteImage(id));
    }

    setSelectedIds(new Set());
    setConfirmBatchDelete(false);
  };

  const handleExecuteDeleteUnused = () => {
    const unusedIds: string[] = [];
    imageBank.forEach((img) => {
      const years = usageMap.get(img.id) || [];
      if (years.length === 0) unusedIds.push(img.id);
    });

    if (unusedIds.length === 0) return;

    if (onDeleteMultipleImages) {
      onDeleteMultipleImages(unusedIds);
    } else {
      unusedIds.forEach((id) => onDeleteImage(id));
    }

    setConfirmUnusedDelete(false);
  };

  const filteredItems = imageBank.filter((item) => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;

    const years = usageMap.get(item.id) || [];
    if (filterUsage === 'used') return years.length > 0;
    if (filterUsage === 'unused') return years.length === 0;
    return true;
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs animate-in fade-in duration-150">
      <div
        className="w-full max-w-4xl bg-neutral-900 border border-neutral-800 rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="px-6 py-4 border-b border-neutral-800 flex items-center justify-between bg-neutral-900/90">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center text-indigo-400">
              <ImageIcon className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white tracking-tight">Banco de Imagens dos Campeões</h2>
              <p className="text-xs text-neutral-400">
                Gerencie, renomeie ou exclua times do banco deste projeto. Upload aceita .PNG sem extensão.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Drag & Drop Upload Banner */}
        <div className="p-4 px-6 border-b border-neutral-800 bg-neutral-950/40">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              handleFiles(e.dataTransfer.files);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-all ${
              isDragging
                ? 'border-indigo-500 bg-indigo-500/10 scale-[1.01]'
                : 'border-neutral-700 hover:border-indigo-400/60 hover:bg-neutral-800/40 bg-neutral-900/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              className="hidden"
              onChange={(e) => handleFiles(e.target.files)}
            />
            <div className="flex items-center justify-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-600/20 text-indigo-400 flex items-center justify-center shrink-0">
                <Upload className="w-5 h-5" />
              </div>
              <div className="text-left">
                <div className="text-xs font-semibold text-white">
                  Clique ou arraste novos arquivos <span className="text-indigo-400">.PNG</span> para adicionar ao projeto
                </div>
                <p className="text-[11px] text-neutral-400">
                  O sistema cadastra o nome sem extensão e deixa o escudo pronto para uso nas edições do pôster.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Toolbar: Search, Filters & Batch Actions */}
        <div className="px-6 py-3 border-b border-neutral-800 bg-neutral-900/80 flex flex-wrap items-center justify-between gap-3">
          {/* Search */}
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filtrar por nome do time..."
              className="w-full pl-9 pr-4 py-1.5 text-xs bg-neutral-800 border border-neutral-700 rounded-lg text-white placeholder-neutral-500 focus:outline-none focus:border-indigo-500"
            />
          </div>

          {/* Filter Pills */}
          <div className="flex items-center gap-1.5 text-xs">
            <button
              onClick={() => setFilterUsage('all')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                filterUsage === 'all'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:text-white'
              }`}
            >
              Todos ({imageBank.length})
            </button>
            <button
              onClick={() => setFilterUsage('used')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                filterUsage === 'used'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:text-white'
              }`}
            >
              No Pôster ({imageBank.length - unusedCount})
            </button>
            <button
              onClick={() => setFilterUsage('unused')}
              className={`px-2.5 py-1 rounded-lg font-medium transition-colors ${
                filterUsage === 'unused'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-neutral-800 text-neutral-400 hover:text-white'
              }`}
            >
              Não Utilizados ({unusedCount})
            </button>
          </div>

          {/* Batch Actions & Clean Unused */}
          <div className="flex items-center gap-2">
            {imageBank.length > 0 && (
              <button
                onClick={handleSelectAll}
                className="px-2.5 py-1 text-xs text-neutral-300 hover:text-white bg-neutral-800 hover:bg-neutral-700 rounded-lg border border-neutral-700 transition-colors flex items-center gap-1.5"
              >
                {selectedIds.size === filteredItems.length && filteredItems.length > 0 ? (
                  <CheckSquare className="w-3.5 h-3.5 text-indigo-400" />
                ) : (
                  <Square className="w-3.5 h-3.5 text-neutral-500" />
                )}
                <span>{selectedIds.size > 0 ? `Desmarcar (${selectedIds.size})` : 'Marcar Todos'}</span>
              </button>
            )}

            {selectedIds.size > 0 && (
              <button
                onClick={() => setConfirmBatchDelete(true)}
                className="px-3 py-1 text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-lg shadow-sm flex items-center gap-1.5 transition-colors animate-in fade-in"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Excluir {selectedIds.size} {selectedIds.size === 1 ? 'Time' : 'Times'}</span>
              </button>
            )}

            {unusedCount > 0 && selectedIds.size === 0 && (
              <button
                onClick={() => setConfirmUnusedDelete(true)}
                className="px-3 py-1 text-xs font-semibold text-amber-300 hover:text-amber-200 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/30 rounded-lg flex items-center gap-1.5 transition-colors"
                title="Remove apenas os times que não venceram nenhuma edição no pôster"
              >
                <Trash2 className="w-3.5 h-3.5 text-amber-400" />
                <span>Limpar Não Usados ({unusedCount})</span>
              </button>
            )}
          </div>
        </div>

        {/* In-UI Confirmation Banners */}
        {confirmBatchDelete && (
          <div className="p-4 bg-rose-950/60 border-b border-rose-800 text-xs text-rose-200 flex items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>
                Tem certeza que deseja excluir os <strong>{selectedIds.size} times selecionados</strong>?
                Eles serão removidos do banco do projeto e desmarcados do pôster.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleExecuteBatchDelete}
                className="px-3 py-1 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-lg transition-colors"
              >
                Sim, Excluir Times
              </button>
              <button
                onClick={() => setConfirmBatchDelete(false)}
                className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-lg transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {confirmUnusedDelete && (
          <div className="p-4 bg-amber-950/60 border-b border-amber-800 text-xs text-amber-200 flex items-center justify-between gap-4 animate-in fade-in">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>
                Deseja remover os <strong>{unusedCount} times que não estão em nenhuma edição</strong> do pôster?
                Apenas os campeões escalados serão mantidos.
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                onClick={handleExecuteDeleteUnused}
                className="px-3 py-1 bg-amber-600 hover:bg-amber-500 text-white font-bold rounded-lg transition-colors"
              >
                Sim, Limpar {unusedCount} Times
              </button>
              <button
                onClick={() => setConfirmUnusedDelete(false)}
                className="px-3 py-1 bg-neutral-800 hover:bg-neutral-700 text-neutral-300 rounded-lg transition-colors"
              >
                Cancelar
              </button>
            </div>
          </div>
        )}

        {/* Image Grid / List */}
        <div className="flex-1 overflow-y-auto p-6">
          {imageBank.length === 0 ? (
            <div className="py-16 text-center text-neutral-500">
              <ImageIcon className="w-12 h-12 mx-auto mb-3 opacity-40" />
              <p className="text-sm font-medium text-neutral-300">Nenhum time no banco de imagens ainda</p>
              <p className="text-xs text-neutral-500 mt-1">
                Faça upload de arquivos .png dos escudos para usá-los no seu template de campeões.
              </p>
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center text-neutral-500">
              <Search className="w-10 h-10 mx-auto mb-2 opacity-40" />
              <p className="text-sm font-medium text-neutral-300">Nenhum time encontrado para o filtro atual</p>
              <button
                onClick={() => {
                  setSearchTerm('');
                  setFilterUsage('all');
                }}
                className="mt-2 text-xs text-indigo-400 hover:underline"
              >
                Limpar filtros de busca
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredItems.map((item) => {
                const isSelected = selectedIds.has(item.id);
                const yearsUsed = usageMap.get(item.id) || [];
                const isUsed = yearsUsed.length > 0;
                const isConfirmingDelete = confirmDeleteId === item.id;

                return (
                  <div
                    key={item.id}
                    className={`group relative flex flex-col p-3 bg-neutral-800/60 hover:bg-neutral-800 border rounded-xl transition-all shadow-xs ${
                      isSelected
                        ? 'border-indigo-500/80 bg-indigo-950/20'
                        : 'border-neutral-700/60'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Checkbox */}
                      <button
                        onClick={() => toggleSelect(item.id)}
                        className="text-neutral-500 hover:text-indigo-400 p-0.5 rounded transition-colors"
                        title={isSelected ? 'Desmarcar' : 'Selecionar'}
                      >
                        {isSelected ? (
                          <CheckSquare className="w-4 h-4 text-indigo-400" />
                        ) : (
                          <Square className="w-4 h-4 text-neutral-600 group-hover:text-neutral-400" />
                        )}
                      </button>

                      {/* Thumbnail */}
                      <div className="w-12 h-12 rounded-lg bg-neutral-950 p-1 flex items-center justify-center shrink-0 border border-neutral-800">
                        <img
                          src={item.url}
                          alt={item.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-contain filter drop-shadow-xs"
                        />
                      </div>

                      {/* Info / Edit Field */}
                      <div className="flex-1 min-w-0">
                        {editingId === item.id ? (
                          <div className="flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editNameValue}
                              onChange={(e) => setEditNameValue(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') saveEditing(item.id);
                                if (e.key === 'Escape') setEditingId(null);
                              }}
                              autoFocus
                              className="w-full px-2 py-1 text-xs bg-neutral-900 border border-indigo-500 rounded text-white focus:outline-none"
                            />
                            <button
                              onClick={() => saveEditing(item.id)}
                              className="p-1 text-emerald-400 hover:text-emerald-300"
                              title="Salvar"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <div>
                            <div className="text-sm font-semibold text-neutral-100 truncate group-hover:text-white">
                              {item.name}
                            </div>
                            <div className="text-[11px] text-neutral-500 truncate font-mono mt-0.5">
                              {item.originalFilename}
                            </div>
                          </div>
                        )}
                      </div>

                      {/* Actions */}
                      {editingId !== item.id && !isConfirmingDelete && (
                        <div className="flex items-center gap-1 opacity-80 group-hover:opacity-100 transition-opacity">
                          <button
                            onClick={() => startEditing(item)}
                            className="p-1.5 text-neutral-400 hover:text-white hover:bg-neutral-700/50 rounded-lg transition-colors"
                            title="Renomear campeão"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(item.id)}
                            className="p-1.5 text-neutral-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors"
                            title="Excluir time do projeto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Inline Delete Confirmation State */}
                    {isConfirmingDelete && (
                      <div className="mt-2 pt-2 border-t border-rose-900/60 flex items-center justify-between text-xs bg-rose-950/40 -mx-3 -mb-3 p-2.5 rounded-b-xl animate-in fade-in">
                        <div className="text-[11px] text-rose-300 font-medium">
                          {isUsed ? `Excluir? (está em ${yearsUsed.length} anos)` : 'Excluir este time?'}
                        </div>
                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={() => handleExecuteSingleDelete(item.id)}
                            className="px-2.5 py-1 text-[11px] font-bold text-white bg-rose-600 hover:bg-rose-500 rounded-md transition-colors"
                          >
                            Sim, Excluir
                          </button>
                          <button
                            onClick={() => setConfirmDeleteId(null)}
                            className="px-2 py-1 text-[11px] text-neutral-300 hover:text-white bg-neutral-800 rounded-md transition-colors"
                          >
                            Não
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Usage Tag */}
                    {!isConfirmingDelete && (
                      <div className="mt-2 pt-1.5 border-t border-neutral-800/80 flex items-center justify-between text-[10px]">
                        {isUsed ? (
                          <span className="text-indigo-300 flex items-center gap-1 font-medium truncate">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0" />
                            <span>
                              {yearsUsed.length} {yearsUsed.length === 1 ? 'edição' : 'edições'} ({yearsUsed.slice(0, 3).join(', ')}{yearsUsed.length > 3 ? '...' : ''})
                            </span>
                          </span>
                        ) : (
                          <span className="text-neutral-500 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-neutral-600 shrink-0" />
                            <span>Não escalado no pôster</span>
                          </span>
                        )}
                        <span className="text-neutral-500 font-mono">
                          ID: {item.id.slice(0, 7)}
                        </span>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-neutral-800 bg-neutral-950 flex items-center justify-between">
          <div className="text-xs text-neutral-400">
            Total no banco: <strong className="text-white font-mono">{imageBank.length}</strong> times • Escalados no pôster: <strong className="text-emerald-400 font-mono">{imageBank.length - unusedCount}</strong>
          </div>
          <button
            onClick={onClose}
            className="px-5 py-2 text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl transition-colors shadow-sm"
          >
            Concluir & Voltar ao Layout
          </button>
        </div>
      </div>
    </div>
  );
};
