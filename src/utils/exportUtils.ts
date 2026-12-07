import { jsPDF } from 'jspdf';
import { toPng, toSvg } from 'html-to-image';
import { ProjectState } from '../types';

export interface ExportProgressCallback {
  (status: string, percentage: number): void;
}

/**
 * Prepares the canvas board element for clean snapshotting with ZERO transparent borders.
 * Strips transforms, transitions, shadows, and margins, and waits for a layout reflow.
 */
async function prepareElementForExport(element: HTMLElement) {
  const originalTransition = element.style.transition;
  const originalTransform = element.style.transform;
  const originalTransformOrigin = element.style.transformOrigin;
  const originalBoxShadow = element.style.boxShadow;
  const originalBorderRadius = element.style.borderRadius;
  const originalMargin = element.style.margin;

  // Immediately strip any scale/zoom and shadows so it renders 1:1 edge-to-edge
  element.style.setProperty('transition', 'none', 'important');
  element.style.setProperty('transform', 'none', 'important');
  element.style.setProperty('transform-origin', '0 0', 'important');
  element.style.setProperty('box-shadow', 'none', 'important');
  element.style.setProperty('border-radius', '0', 'important');
  element.style.setProperty('margin', '0', 'important');

  // Force synchronous browser layout reflow
  void element.offsetHeight;
  void element.offsetWidth;

  // Wait two animation frames so the browser paints the unscaled element
  await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));

  return () => {
    element.style.transition = originalTransition;
    element.style.transform = originalTransform;
    element.style.transformOrigin = originalTransformOrigin;
    element.style.boxShadow = originalBoxShadow;
    element.style.borderRadius = originalBorderRadius;
    element.style.margin = originalMargin;
  };
}

function resolveCanvasBackground(project: ProjectState): string {
  const { backgroundColor, backgroundGradient } = project.canvas;
  if (backgroundGradient.enabled) {
    if (backgroundGradient.type === 'linear') {
      return `linear-gradient(${backgroundGradient.angle}deg, ${backgroundGradient.color1}, ${backgroundGradient.color2})`;
    } else {
      return `radial-gradient(circle at center, ${backgroundGradient.color1}, ${backgroundGradient.color2})`;
    }
  }
  return backgroundColor || '#110931';
}

export async function exportToPdf(
  element: HTMLElement,
  project: ProjectState,
  onProgress?: ExportProgressCallback
): Promise<void> {
  onProgress?.('Preparando documento PDF em alta resolução...', 20);

  const { width, height } = project.canvas;
  const isLandscape = width > height;

  const restoreStyles = await prepareElementForExport(element);

  try {
    onProgress?.('Renderizando arte gráfica em resolução máxima...', 50);

    const bg = resolveCanvasBackground(project);
    const dataUrl = await toPng(element, {
      width,
      height,
      canvasWidth: Math.round(width * 2),
      canvasHeight: Math.round(height * 2),
      pixelRatio: 2,
      quality: 1,
      skipFonts: false,
      cacheBust: false,
      backgroundColor: project.canvas.backgroundGradient.enabled ? project.canvas.backgroundGradient.color1 : bg,
      style: {
        transform: 'none',
        transformOrigin: '0 0',
        transition: 'none',
        boxShadow: 'none',
        borderRadius: '0',
        margin: '0',
        padding: '0',
        left: '0',
        top: '0',
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        background: bg,
      },
      filter: (node: Node) => {
        if (node instanceof HTMLElement) {
          if (node.classList?.contains('pointer-events-none') && !node.classList?.contains('bg-layer')) {
            return false;
          }
        }
        return true;
      },
    });

    onProgress?.('Gerando arquivo PDF vetorial pronto para gráfica...', 80);

    const pdf = new jsPDF({
      orientation: isLandscape ? 'landscape' : 'portrait',
      unit: 'pt',
      format: [width, height],
      compress: true,
    });

    const pageWidth = pdf.internal.pageSize.getWidth();
    const pageHeight = pdf.internal.pageSize.getHeight();

    // Fill page edge-to-edge with zero margins and exact dimensions
    pdf.addImage(dataUrl, 'PNG', 0, 0, pageWidth, pageHeight, undefined, 'FAST');
    onProgress?.('Concluído!', 100);

    const cleanName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    pdf.save(`${cleanName}-campeoes.pdf`);
  } finally {
    restoreStyles();
  }
}

export async function exportToPng(
  element: HTMLElement,
  project: ProjectState,
  scaleMultiplier: number = 2,
  onProgress?: ExportProgressCallback
): Promise<void> {
  onProgress?.(`Renderizando imagem PNG ${scaleMultiplier}x nas extremidades exatas...`, 30);

  const { width, height } = project.canvas;
  const restoreStyles = await prepareElementForExport(element);

  try {
    onProgress?.('Gerando pixels da imagem...', 65);

    const bg = resolveCanvasBackground(project);
    const dataUrl = await toPng(element, {
      width,
      height,
      canvasWidth: Math.round(width * scaleMultiplier),
      canvasHeight: Math.round(height * scaleMultiplier),
      pixelRatio: scaleMultiplier,
      quality: 1,
      skipFonts: false,
      cacheBust: false,
      backgroundColor: project.canvas.backgroundGradient.enabled ? project.canvas.backgroundGradient.color1 : bg,
      style: {
        transform: 'none',
        transformOrigin: '0 0',
        transition: 'none',
        boxShadow: 'none',
        borderRadius: '0',
        margin: '0',
        padding: '0',
        left: '0',
        top: '0',
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        background: bg,
      },
      filter: (node: Node) => {
        if (node instanceof HTMLElement) {
          if (node.classList?.contains('pointer-events-none') && !node.classList?.contains('bg-layer')) {
            return false;
          }
        }
        return true;
      },
    });

    onProgress?.('Baixando arquivo...', 90);
    const link = document.createElement('a');
    const cleanName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${cleanName}-${scaleMultiplier}x.png`;
    link.href = dataUrl;
    link.click();
    onProgress?.('Concluído!', 100);
  } finally {
    restoreStyles();
  }
}

export async function exportToSvg(
  element: HTMLElement,
  project: ProjectState,
  onProgress?: ExportProgressCallback
): Promise<void> {
  onProgress?.('Gerando código SVG vetorial...', 40);

  const { width, height } = project.canvas;
  const restoreStyles = await prepareElementForExport(element);

  try {
    const bg = resolveCanvasBackground(project);
    const dataUrl = await toSvg(element, {
      width,
      height,
      skipFonts: false,
      cacheBust: false,
      backgroundColor: project.canvas.backgroundGradient.enabled ? project.canvas.backgroundGradient.color1 : bg,
      style: {
        transform: 'none',
        transformOrigin: '0 0',
        transition: 'none',
        boxShadow: 'none',
        borderRadius: '0',
        margin: '0',
        padding: '0',
        left: '0',
        top: '0',
        position: 'relative',
        width: `${width}px`,
        height: `${height}px`,
        background: bg,
      },
      filter: (node: Node) => {
        if (node instanceof HTMLElement) {
          if (node.classList?.contains('pointer-events-none') && !node.classList?.contains('bg-layer')) {
            return false;
          }
        }
        return true;
      },
    });

    onProgress?.('Baixando SVG vetorial...', 85);
    const link = document.createElement('a');
    const cleanName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    link.download = `${cleanName}-campeoes.svg`;
    link.href = dataUrl;
    link.click();
    onProgress?.('Concluído!', 100);
  } finally {
    restoreStyles();
  }
}

export function exportProjectJson(project: ProjectState): void {
  const jsonStr = JSON.stringify(project, null, 2);
  const blob = new Blob([jsonStr], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  const cleanName = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  link.download = `${cleanName}-projeto.json`;
  link.href = url;
  link.click();
  URL.revokeObjectURL(url);
}
