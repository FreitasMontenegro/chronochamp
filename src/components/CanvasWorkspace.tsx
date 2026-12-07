import React, { useRef, useState, useMemo, useEffect } from 'react';
import { ProjectState, YearCell, SnapGuide } from '../types';
import { calculateSnap, BoundingBox } from '../utils/snapUtils';
import {
  Trophy,
  Image as ImageIcon,
  Sparkles,
  ZoomIn,
  ZoomOut,
  Maximize2,
  Move,
  Magnet,
  CheckSquare,
  Layers,
  RotateCcw,
  Edit3
} from 'lucide-react';

interface CanvasWorkspaceProps {
  project: ProjectState;
  selectedCellIds: string[];
  isTitleSelected: boolean;
  onSelectCells: (ids: string[], multiSelect: boolean) => void;
  onSelectTitle: (selected: boolean) => void;
  onOpenImagePickerForSelection: () => void;
  onOpenTitleEditor: () => void;
  onResetSelectedToDefault: () => void;
  onUpdateCellOverride: (cellId: string, updates: Partial<NonNullable<YearCell['override']>>) => void;
  onUpdateTitleOffset: (xOffset: number, yOffset: number) => void;
  canvasRef?: React.RefObject<HTMLDivElement | null>;
  zoom: number;
  setZoom: React.Dispatch<React.SetStateAction<number>>;
  onOpenCanvasDimensions?: () => void;
}

export const CanvasWorkspace: React.FC<CanvasWorkspaceProps> = ({
  project,
  selectedCellIds,
  isTitleSelected,
  onSelectCells,
  onSelectTitle,
  onOpenImagePickerForSelection,
  onOpenTitleEditor,
  onResetSelectedToDefault,
  onUpdateCellOverride,
  onUpdateTitleOffset,
  canvasRef,
  zoom,
  setZoom,
  onOpenCanvasDimensions,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const localCanvasRef = useRef<HTMLDivElement>(null);
  const effectiveCanvasRef = canvasRef || localCanvasRef;
  const [activeGuides, setActiveGuides] = useState<SnapGuide[]>([]);

  // Dragging state
  const [draggingTarget, setDraggingTarget] = useState<
    | { type: 'title'; startMouseX: number; startMouseY: number; initialX: number; initialY: number }
    | { type: 'cell'; cellId: string; startMouseX: number; startMouseY: number; initialX: number; initialY: number }
    | null
  >(null);

  const imageBankMap = useMemo(() => {
    return new Map(project.imageBank.map((img) => [img.id, img]));
  }, [project.imageBank]);

  // Calculate layout coordinates for each cell in the grid with optional centering for the last row
  const cellPositions = useMemo(() => {
    const { columns, gapX, gapY, marginTop, marginHorizontal, cellWidth, cellHeight, centerLastRow } = project.grid;
    const totalCells = project.cells.length;
    const totalRows = Math.ceil(totalCells / columns);
    const lastRowIndex = totalRows - 1;
    const itemsInLastRow = totalCells % columns === 0 ? columns : totalCells % columns;

    // Calculate offset for the last row if centering is enabled and it has fewer items
    let lastRowXOffset = 0;
    if (centerLastRow && itemsInLastRow > 0 && itemsInLastRow < columns) {
      const fullRowWidth = columns * cellWidth + (columns - 1) * gapX;
      const lastRowWidth = itemsInLastRow * cellWidth + (itemsInLastRow - 1) * gapX;
      lastRowXOffset = (fullRowWidth - lastRowWidth) / 2;
    }

    const posMap = new Map<string, { x: number; y: number; width: number; height: number; row: number; col: number }>();

    project.cells.forEach((cell, index) => {
      const row = Math.floor(index / columns);
      const col = index % columns;

      let baseX = marginHorizontal + col * (cellWidth + gapX);
      if (row === lastRowIndex && lastRowXOffset > 0) {
        baseX += lastRowXOffset;
      }

      const baseY = marginTop + row * (cellHeight + gapY);

      const x = baseX + (cell.override?.xOffset || 0);
      const y = baseY + (cell.override?.yOffset || 0);

      posMap.set(cell.id, {
        x,
        y,
        width: cellWidth,
        height: cellHeight,
        row,
        col,
      });
    });

    return posMap;
  }, [project.cells, project.grid]);

  // Calculate title position and bounding box
  const titleBox = useMemo<BoundingBox>(() => {
    const t = project.title;
    const width = Math.min(project.canvas.width - 80, 960);
    const height = (t.fontSize + t.subtitleFontSize) * 1.5;
    const x = (project.canvas.width - width) / 2 + t.xOffset;
    const y = t.yOffset;
    return { x, y, width, height };
  }, [project.title, project.canvas.width]);

  // Handle Drag Move with Magnetic Snapping
  useEffect(() => {
    if (!draggingTarget) return;

    const handleMouseMove = (e: MouseEvent) => {
      const deltaX = (e.clientX - draggingTarget.startMouseX) / zoom;
      const deltaY = (e.clientY - draggingTarget.startMouseY) / zoom;

      const rawNewX = draggingTarget.initialX + deltaX;
      const rawNewY = draggingTarget.initialY + deltaY;

      if (draggingTarget.type === 'title') {
        let finalX = rawNewX;
        let finalY = rawNewY;

        if (project.snapMagnetic) {
          const currentBox: BoundingBox = {
            x: (project.canvas.width - titleBox.width) / 2 + rawNewX,
            y: rawNewY,
            width: titleBox.width,
            height: titleBox.height,
          };

          const snap = calculateSnap(
            currentBox,
            [],
            project.canvas.width,
            project.canvas.height,
            project.snapTolerance
          );

          setActiveGuides(snap.guides);
          finalX = snap.x - (project.canvas.width - titleBox.width) / 2;
          finalY = snap.y;
        }

        onUpdateTitleOffset(Math.round(finalX), Math.round(finalY));
      } else if (draggingTarget.type === 'cell') {
        const cellPos = cellPositions.get(draggingTarget.cellId);
        if (!cellPos) return;

        let finalOffsetX = rawNewX;
        let finalOffsetY = rawNewY;

        if (project.snapMagnetic) {
          const otherBoxes: BoundingBox[] = [];
          cellPositions.forEach((pos, id) => {
            if (id !== draggingTarget.cellId) {
              otherBoxes.push({
                x: pos.x,
                y: pos.y,
                width: pos.width,
                height: pos.height,
              });
            }
          });

          const currentBox: BoundingBox = {
            x: cellPos.x - (project.cells.find((c) => c.id === draggingTarget.cellId)?.override?.xOffset || 0) + rawNewX,
            y: cellPos.y - (project.cells.find((c) => c.id === draggingTarget.cellId)?.override?.yOffset || 0) + rawNewY,
            width: cellPos.width,
            height: cellPos.height,
          };

          const snap = calculateSnap(
            currentBox,
            otherBoxes,
            project.canvas.width,
            project.canvas.height,
            project.snapTolerance
          );

          setActiveGuides(snap.guides);
          finalOffsetX = snap.x - (cellPos.x - (project.cells.find((c) => c.id === draggingTarget.cellId)?.override?.xOffset || 0));
          finalOffsetY = snap.y - (cellPos.y - (project.cells.find((c) => c.id === draggingTarget.cellId)?.override?.yOffset || 0));
        }

        onUpdateCellOverride(draggingTarget.cellId, {
          xOffset: Math.round(finalOffsetX),
          yOffset: Math.round(finalOffsetY),
        });
      }
    };

    const handleMouseUp = () => {
      setDraggingTarget(null);
      setActiveGuides([]);
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [
    draggingTarget,
    zoom,
    project.snapMagnetic,
    project.snapTolerance,
    project.canvas.width,
    project.canvas.height,
    cellPositions,
    titleBox,
    onUpdateTitleOffset,
    onUpdateCellOverride,
    project.cells,
  ]);

  const handleCanvasBackgroundClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget || (e.target as HTMLElement).id === 'canvas-board') {
      onSelectCells([], false);
      onSelectTitle(false);
    }
  };

  const canvasBgStyle: React.CSSProperties = useMemo(() => {
    const { backgroundColor, backgroundGradient } = project.canvas;

    let bg = backgroundColor;
    if (backgroundGradient.enabled) {
      if (backgroundGradient.type === 'linear') {
        bg = `linear-gradient(${backgroundGradient.angle}deg, ${backgroundGradient.color1}, ${backgroundGradient.color2})`;
      } else {
        bg = `radial-gradient(circle at center, ${backgroundGradient.color1}, ${backgroundGradient.color2})`;
      }
    }

    return {
      width: `${project.canvas.width}px`,
      height: `${project.canvas.height}px`,
      background: bg,
      position: 'relative' as const,
      transform: `scale(${zoom})`,
      transformOrigin: 'top center',
      boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.8), 0 0 0 1px rgba(255, 255, 255, 0.1)',
    };
  }, [project.canvas, zoom]);

  const hasOverridesInSelection = selectedCellIds.some((id) => {
    const cell = project.cells.find((c) => c.id === id);
    return !!cell?.override && Object.keys(cell.override).length > 0;
  });

  // Distribuir itens selecionados de maneira igual (horizontal ou vertical)
  const handleDistributeSelectedEqually = () => {
    if (selectedCellIds.length < 3) return;

    type PosItem = {
      id: string;
      pos: { x: number; y: number; width: number; height: number; row: number; col: number };
      cell: YearCell;
    };

    const items: PosItem[] = [];
    selectedCellIds.forEach((id) => {
      const pos = cellPositions.get(id);
      const cell = project.cells.find((c) => c.id === id);
      if (pos && cell) {
        items.push({ id, pos, cell });
      }
    });

    if (items.length < 3) return;

    const xs = items.map((i) => i.pos.x);
    const ys = items.map((i) => i.pos.y);
    const minX = Math.min(...xs);
    const maxX = Math.max(...xs);
    const minY = Math.min(...ys);
    const maxY = Math.max(...ys);

    const spanX = maxX - minX;
    const spanY = maxY - minY;

    if (spanX >= spanY) {
      items.sort((a, b) => a.pos.x - b.pos.x);
      const step = spanX / (items.length - 1);

      items.forEach((item, index) => {
        const targetX = minX + index * step;
        const currentOverrideX = item.cell.override?.xOffset || 0;
        const deltaX = targetX - item.pos.x;
        onUpdateCellOverride(item.id, {
          xOffset: currentOverrideX + deltaX,
        });
      });
    } else {
      items.sort((a, b) => a.pos.y - b.pos.y);
      const step = spanY / (items.length - 1);

      items.forEach((item, index) => {
        const targetY = minY + index * step;
        const currentOverrideY = item.cell.override?.yOffset || 0;
        const deltaY = targetY - item.pos.y;
        onUpdateCellOverride(item.id, {
          yOffset: currentOverrideY + deltaY,
        });
      });
    }
  };

  return (
    <div
      ref={containerRef}
      className="flex-1 bg-neutral-950/90 relative overflow-auto flex flex-col items-center justify-start p-4 sm:p-8 select-none"
      onClick={handleCanvasBackgroundClick}
    >
      {/* Zoom and Fit controls MOVED TO THE SIDE (bottom-left or bottom-right of viewport, away from inspector!) */}
      <div className="fixed bottom-6 left-6 z-30 flex items-center gap-1.5 p-1.5 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-xl shadow-2xl">
        <button
          onClick={() => setZoom((z) => Math.max(0.2, Number((z - 0.1).toFixed(2))))}
          className="p-1.5 text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors"
          title="Diminuir Zoom"
        >
          <ZoomOut className="w-4 h-4" />
        </button>

        <button
          onClick={() => setZoom(1.0)}
          className="text-xs font-mono font-bold text-indigo-400 hover:text-indigo-300 hover:bg-neutral-800/80 px-2 py-1 rounded transition-colors min-w-[54px] text-center"
          title="Clique para voltar para 100%"
        >
          {Math.round(zoom * 100)}%
        </button>

        <button
          onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.1).toFixed(2))))}
          className="p-1.5 text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors"
          title="Aumentar Zoom"
        >
          <ZoomIn className="w-4 h-4" />
        </button>

        <div className="w-px h-4 bg-neutral-700 mx-1" />

        <button
          onClick={() => {
            if (containerRef.current) {
              const cW = containerRef.current.clientWidth - 60;
              const cH = containerRef.current.clientHeight - 60;
              const sX = cW / project.canvas.width;
              const sY = cH / project.canvas.height;
              setZoom(Number(Math.min(Math.max(Math.min(sX, sY), 0.25), 1.2).toFixed(2)));
            }
          }}
          className="px-2.5 py-1 text-xs font-medium text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors flex items-center gap-1.5"
          title="Ajustar visualização ao tamanho da tela"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Ajustar à Tela</span>
        </button>

        {onOpenCanvasDimensions && (
          <>
            <div className="w-px h-4 bg-neutral-700 mx-1" />
            <button
              onClick={onOpenCanvasDimensions}
              className="px-2.5 py-1 text-xs font-mono font-bold text-neutral-300 hover:text-white hover:bg-neutral-800 rounded-lg transition-colors flex items-center gap-1.5"
              title="Escolher as dimensões da imagem final"
            >
              <Maximize2 className="w-3.5 h-3.5 text-cyan-400" />
              <span>{project.canvas.width}×{project.canvas.height}</span>
            </button>
          </>
        )}
      </div>

      {/* Multi-Selection or Individual Floating Toolbar */}
      {selectedCellIds.length > 0 && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-3.5 py-2 bg-neutral-900/95 backdrop-blur-md border border-indigo-500/40 rounded-xl shadow-2xl animate-in fade-in duration-200">
          <div className="flex items-center gap-2 text-xs text-neutral-200 font-medium pr-1">
            <CheckSquare className="w-4 h-4 text-indigo-400" />
            <span>
              {selectedCellIds.length === 1
                ? `Ano ${project.cells.find((c) => c.id === selectedCellIds[0])?.year}`
                : `${selectedCellIds.length} anos selecionados`}
            </span>
          </div>

          <div className="w-px h-4 bg-neutral-700" />

          {/* Trocar Campeão */}
          <button
            onClick={onOpenImagePickerForSelection}
            className="px-3 py-1 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            <span>Trocar Campeão</span>
          </button>

          {/* Colocar no Padrão do Grid Button */}
          {hasOverridesInSelection && (
            <button
              onClick={onResetSelectedToDefault}
              className="px-2.5 py-1 text-xs font-medium text-cyan-300 bg-cyan-950/60 hover:bg-cyan-900/80 border border-cyan-800/60 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
              title="Restaura o alinhamento, fonte e tamanho para o padrão exato do grid"
            >
              <RotateCcw className="w-3.5 h-3.5 text-cyan-400" />
              <span>Colocar no Padrão</span>
            </button>
          )}

          {/* Distribuir Selecionados de Maneira Igual */}
          {selectedCellIds.length >= 3 && (
            <button
              onClick={handleDistributeSelectedEqually}
              className="px-2.5 py-1 text-xs font-medium text-emerald-300 bg-emerald-950/60 hover:bg-emerald-900/80 border border-emerald-800/60 rounded-lg flex items-center gap-1.5 shadow-sm transition-colors"
              title="Distribui os itens selecionados em distâncias perfeitamente iguais"
            >
              <Sparkles className="w-3.5 h-3.5 text-emerald-400" />
              <span>Distribuir Igual</span>
            </button>
          )}

          <button
            onClick={() => onSelectCells([], false)}
            className="text-xs text-neutral-400 hover:text-white px-2 py-0.5 rounded hover:bg-neutral-800 transition-colors"
          >
            Limpar
          </button>
        </div>
      )}

      {/* Canvas Top Info & Quick Dimensions Bar */}
      <div className="w-full max-w-4xl flex items-center justify-between pb-3 text-xs text-neutral-400 z-10 shrink-0">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-neutral-200">{project.name}</span>
          <span className="text-neutral-600">•</span>
          <span>{project.cells.length} edições ({project.grid.startYear} a {project.grid.endYear})</span>
        </div>

        {onOpenCanvasDimensions && (
          <button
            onClick={onOpenCanvasDimensions}
            className="flex items-center gap-1.5 px-3 py-1 rounded-lg bg-neutral-900/90 border border-neutral-800 hover:border-indigo-500/60 text-neutral-300 hover:text-white transition-all shadow-xs"
            title="Clique para escolher as dimensões da imagem final"
          >
            <Maximize2 className="w-3.5 h-3.5 text-indigo-400" />
            <span>Dimensões da Imagem: <strong className="text-white font-mono">{project.canvas.width} × {project.canvas.height} px</strong> ({project.canvas.preset})</span>
          </button>
        )}
      </div>

      {/* Main Exportable Canvas Board */}
      <div
        ref={effectiveCanvasRef}
        id="canvas-board"
        style={canvasBgStyle}
        className="overflow-hidden rounded-none shrink-0"
      >
        {/* Background Image Layer */}
        {project.canvas.backgroundImage?.url && (
          <div
            className="absolute inset-0 pointer-events-none bg-layer"
            style={{
              backgroundImage: `url(${project.canvas.backgroundImage.url})`,
              backgroundSize: project.canvas.backgroundImage.fit || 'cover',
              backgroundPosition: 'center',
              opacity: project.canvas.backgroundImage.opacity ?? 0.3,
              filter: `blur(${project.canvas.backgroundImage.blur || 0}px)`,
            }}
          />
        )}

        {/* Top Header Banner */}
        {project.canvas.headerBanner?.enabled && (
          <div
            className="w-full flex items-center justify-center font-bold tracking-widest uppercase border-b border-white/5 relative z-10"
            style={{
              height: `${project.canvas.headerBanner.height}px`,
              backgroundColor: project.canvas.headerBanner.backgroundColor || 'transparent',
              color: project.canvas.headerBanner.textColor || '#94a3b8',
              fontSize: '12px',
              letterSpacing: '3px',
            }}
          >
            {project.canvas.headerBanner.text}
          </div>
        )}

        {/* Title & Subtitle Element (with double-click for full modal editor) */}
        {project.title.enabled && (
          <div
            onClick={(e) => {
              e.stopPropagation();
              onSelectTitle(true);
              onSelectCells([], false);
            }}
            onDoubleClick={(e) => {
              e.stopPropagation();
              onOpenTitleEditor();
            }}
            onMouseDown={(e) => {
              if (e.button !== 0) return;
              e.stopPropagation();
              onSelectTitle(true);
              onSelectCells([], false);
              setDraggingTarget({
                type: 'title',
                startMouseX: e.clientX,
                startMouseY: e.clientY,
                initialX: project.title.xOffset,
                initialY: project.title.yOffset,
              });
            }}
            style={{
              position: 'absolute',
              top: `${project.title.yOffset}px`,
              left: '50%',
              transform: `translateX(calc(-50% + ${project.title.xOffset}px))`,
              textAlign: project.title.textAlign,
              color: project.title.color,
              fontFamily: project.title.fontFamily,
              cursor: 'move',
              zIndex: 20,
              width: '90%',
              maxWidth: '960px',
              textShadow: project.title.textShadow
                ? `0 ${project.title.shadowBlur / 2}px ${project.title.shadowBlur}px ${project.title.shadowColor}`
                : 'none',
            }}
            className={`group rounded-xl p-2 transition-all relative ${
              isTitleSelected
                ? 'ring-2 ring-indigo-500 ring-offset-2 ring-offset-black/50 bg-indigo-950/20'
                : 'hover:ring-1 hover:ring-white/30'
            }`}
            title="Arraste para reposicionar ou dê duplo clique para editar o título"
          >
            {/* Quick edit hint when hovered */}
            <div className="absolute -top-3 right-2 opacity-0 group-hover:opacity-100 transition-opacity bg-neutral-900 border border-neutral-700 text-[10px] text-neutral-300 px-2 py-0.5 rounded shadow pointer-events-none flex items-center gap-1">
              <Edit3 className="w-3 h-3 text-indigo-400" />
              <span>Duplo clique para editar texto</span>
            </div>

            {/* Title Line 1 */}
            <div
              style={{
                fontSize: `${project.title.fontSize}px`,
                letterSpacing: `${project.title.letterSpacing}px`,
                lineHeight: project.title.lineHeight,
              }}
              className="font-black uppercase tracking-tight"
            >
              {project.title.text}
            </div>

            {/* Subtitle Line 2 */}
            {project.title.subtitle && (
              <div
                style={{
                  fontSize: `${project.title.subtitleFontSize}px`,
                  color: project.title.subtitleColor || project.title.color,
                  letterSpacing: `${project.title.letterSpacing * 0.8}px`,
                  lineHeight: project.title.lineHeight,
                }}
                className="font-black uppercase tracking-tight mt-1"
              >
                {project.title.subtitle}
              </div>
            )}
          </div>
        )}

        {/* Champion Cells Grid */}
        {project.cells.map((cell) => {
          const pos = cellPositions.get(cell.id);
          if (!pos) return null;

          const isSelected = selectedCellIds.includes(cell.id);
          const bankItem = cell.imageId ? imageBankMap.get(cell.imageId) : undefined;
          const displayImageUrl = bankItem?.url || cell.customImageUrl;
          const championName = bankItem?.name || cell.championName || 'Sem Campeão';

          // Override properties or grid defaults
          const yearText = cell.override?.yearText !== undefined ? cell.override.yearText : cell.year;
          const yearColor = cell.override?.yearColor || project.grid.yearColor;
          const yearFontSize = cell.override?.yearFontSize || project.grid.yearFontSize;
          const yearFontFamily = cell.override?.yearFontFamily || project.grid.yearFontFamily;
          const imageScalePercent = cell.override?.imageScale || project.grid.imageScale;
          const borderColor = cell.override?.borderColor || project.grid.cellBorderColor;
          const backgroundColor = cell.override?.backgroundColor || project.grid.cellBackgroundColor;

          return (
            <div
              key={cell.id}
              onClick={(e) => {
                e.stopPropagation();
                const isMulti = e.ctrlKey || e.metaKey || e.shiftKey;
                onSelectCells([cell.id], isMulti);
                onSelectTitle(false);
              }}
              onDoubleClick={(e) => {
                e.stopPropagation();
                onSelectCells([cell.id], false);
                onOpenImagePickerForSelection();
              }}
              onMouseDown={(e) => {
                if (e.button !== 0) return;
                const isMulti = e.ctrlKey || e.metaKey || e.shiftKey;
                if (!isMulti && !isSelected) {
                  onSelectCells([cell.id], false);
                }
                setDraggingTarget({
                  type: 'cell',
                  cellId: cell.id,
                  startMouseX: e.clientX,
                  startMouseY: e.clientY,
                  initialX: cell.override?.xOffset || 0,
                  initialY: cell.override?.yOffset || 0,
                });
              }}
              style={{
                position: 'absolute',
                left: `${pos.x}px`,
                top: `${pos.y}px`,
                width: `${pos.width}px`,
                height: `${pos.height}px`,
                borderRadius: `${project.grid.cellBorderRadius}px`,
                borderWidth: `${project.grid.cellBorderWidth}px`,
                borderStyle: 'solid',
                borderColor: isSelected ? '#6366f1' : borderColor,
                backgroundColor: backgroundColor,
                cursor: 'pointer',
                zIndex: isSelected ? 15 : 5,
              }}
              className={`flex flex-col items-center justify-between p-2 select-none transition-all group ${
                isSelected
                  ? 'ring-2 ring-indigo-400 ring-offset-2 ring-offset-black/70 shadow-lg scale-[1.02]'
                  : 'hover:border-white/40'
              }`}
            >
              {/* Year label top if yearPosition is 'top' */}
              {project.grid.yearPosition === 'top' && (
                <div
                  style={{
                    fontFamily: yearFontFamily,
                    fontSize: `${yearFontSize}px`,
                    color: yearColor,
                    letterSpacing: `${project.grid.yearLetterSpacing}px`,
                    marginBottom: `${project.grid.yearSpacing}px`,
                  }}
                  className="font-bold tracking-tight text-center leading-none"
                >
                  {yearText}
                </div>
              )}

              {/* Champion Badge Image or Placeholder */}
              <div
                className="flex-1 w-full flex items-center justify-center overflow-hidden relative"
                style={{
                  padding: `${project.grid.imagePadding}px`,
                }}
              >
                {displayImageUrl ? (
                  <img
                    src={displayImageUrl}
                    alt={championName}
                    referrerPolicy="no-referrer"
                    style={{
                      maxHeight: `${imageScalePercent}%`,
                      maxWidth: `${imageScalePercent}%`,
                    }}
                    className="object-contain filter drop-shadow-md group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <div
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectCells([cell.id], false);
                      onOpenImagePickerForSelection();
                    }}
                    className="w-full h-full rounded-lg border border-dashed border-white/20 hover:border-indigo-400 hover:bg-indigo-500/10 flex flex-col items-center justify-center text-white/30 hover:text-indigo-300 transition-all gap-1 cursor-pointer"
                    title="Clique para escolher o campeão deste ano"
                  >
                    <Trophy className="w-5 h-5 opacity-40 group-hover:opacity-100 group-hover:scale-110 transition-all" />
                    <span className="text-[10px] font-semibold tracking-wider uppercase opacity-60">
                      Escudo
                    </span>
                  </div>
                )}
              </div>

              {/* Year label bottom if yearPosition is 'bottom' */}
              {project.grid.yearPosition === 'bottom' && (
                <div
                  style={{
                    fontFamily: yearFontFamily,
                    fontSize: `${yearFontSize}px`,
                    color: yearColor,
                    letterSpacing: `${project.grid.yearLetterSpacing}px`,
                    marginTop: `${project.grid.yearSpacing}px`,
                  }}
                  className="font-bold tracking-tight text-center leading-none"
                >
                  {yearText}
                </div>
              )}
            </div>
          );
        })}

        {/* Magnetic Snapping Guide Lines */}
        {activeGuides.map((guide, idx) => {
          if (guide.type === 'vertical') {
            return (
              <div
                key={idx}
                className="absolute z-40 pointer-events-none"
                style={{
                  left: `${guide.position}px`,
                  top: `${guide.start}px`,
                  width: '1.5px',
                  height: `${guide.end - guide.start}px`,
                  backgroundColor: '#06b6d4',
                  boxShadow: '0 0 8px #06b6d4',
                }}
              />
            );
          } else {
            return (
              <div
                key={idx}
                className="absolute z-40 pointer-events-none"
                style={{
                  top: `${guide.position}px`,
                  left: `${guide.start}px`,
                  height: '1.5px',
                  width: `${guide.end - guide.start}px`,
                  backgroundColor: '#06b6d4',
                  boxShadow: '0 0 8px #06b6d4',
                }}
              />
            );
          }
        })}
      </div>
    </div>
  );
};
