import { SnapGuide } from '../types';

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface SnapResult {
  x: number;
  y: number;
  guides: SnapGuide[];
  snappedX: boolean;
  snappedY: boolean;
}

export function calculateSnap(
  target: BoundingBox,
  others: BoundingBox[],
  canvasWidth: number,
  canvasHeight: number,
  tolerance: number = 8
): SnapResult {
  let bestX = target.x;
  let bestY = target.y;
  let minDiffX = tolerance + 1;
  let minDiffY = tolerance + 1;
  const guides: SnapGuide[] = [];
  let snappedX = false;
  let snappedY = false;

  const targetCenterX = target.x + target.width / 2;
  const targetRight = target.x + target.width;
  const targetCenterY = target.y + target.height / 2;
  const targetBottom = target.y + target.height;

  // 1. Canvas Center Snapping
  const canvasCenterX = canvasWidth / 2;
  const canvasCenterY = canvasHeight / 2;

  // Horizontal canvas center snap
  const distCanvasCenterX = Math.abs(targetCenterX - canvasCenterX);
  if (distCanvasCenterX <= tolerance && distCanvasCenterX < minDiffX) {
    minDiffX = distCanvasCenterX;
    bestX = canvasCenterX - target.width / 2;
    snappedX = true;
    guides.push({
      type: 'vertical',
      position: canvasCenterX,
      start: 0,
      end: canvasHeight,
    });
  }

  // Vertical canvas center snap
  const distCanvasCenterY = Math.abs(targetCenterY - canvasCenterY);
  if (distCanvasCenterY <= tolerance && distCanvasCenterY < minDiffY) {
    minDiffY = distCanvasCenterY;
    bestY = canvasCenterY - target.height / 2;
    snappedY = true;
    guides.push({
      type: 'horizontal',
      position: canvasCenterY,
      start: 0,
      end: canvasWidth,
    });
  }

  // 2. Snap to other elements
  for (const other of others) {
    const otherCenterX = other.x + other.width / 2;
    const otherRight = other.x + other.width;
    const otherCenterY = other.y + other.height / 2;
    const otherBottom = other.y + other.height;

    // --- X Snapping ---
    // Left to Left
    const dLeftLeft = Math.abs(target.x - other.x);
    if (dLeftLeft <= tolerance && dLeftLeft < minDiffX) {
      minDiffX = dLeftLeft;
      bestX = other.x;
      snappedX = true;
      guides.push({
        type: 'vertical',
        position: other.x,
        start: Math.min(target.y, other.y),
        end: Math.max(targetBottom, otherBottom),
      });
    }

    // Right to Right
    const dRightRight = Math.abs(targetRight - otherRight);
    if (dRightRight <= tolerance && dRightRight < minDiffX) {
      minDiffX = dRightRight;
      bestX = otherRight - target.width;
      snappedX = true;
      guides.push({
        type: 'vertical',
        position: otherRight,
        start: Math.min(target.y, other.y),
        end: Math.max(targetBottom, otherBottom),
      });
    }

    // Center to Center X
    const dCenterCenterX = Math.abs(targetCenterX - otherCenterX);
    if (dCenterCenterX <= tolerance && dCenterCenterX < minDiffX) {
      minDiffX = dCenterCenterX;
      bestX = otherCenterX - target.width / 2;
      snappedX = true;
      guides.push({
        type: 'vertical',
        position: otherCenterX,
        start: Math.min(target.y, other.y),
        end: Math.max(targetBottom, otherBottom),
      });
    }

    // --- Y Snapping ---
    // Top to Top
    const dTopTop = Math.abs(target.y - other.y);
    if (dTopTop <= tolerance && dTopTop < minDiffY) {
      minDiffY = dTopTop;
      bestY = other.y;
      snappedY = true;
      guides.push({
        type: 'horizontal',
        position: other.y,
        start: Math.min(target.x, other.x),
        end: Math.max(targetRight, otherRight),
      });
    }

    // Bottom to Bottom
    const dBottomBottom = Math.abs(targetBottom - otherBottom);
    if (dBottomBottom <= tolerance && dBottomBottom < minDiffY) {
      minDiffY = dBottomBottom;
      bestY = otherBottom - target.height;
      snappedY = true;
      guides.push({
        type: 'horizontal',
        position: otherBottom,
        start: Math.min(target.x, other.x),
        end: Math.max(targetRight, otherRight),
      });
    }

    // Center to Center Y
    const dCenterCenterY = Math.abs(targetCenterY - otherCenterY);
    if (dCenterCenterY <= tolerance && dCenterCenterY < minDiffY) {
      minDiffY = dCenterCenterY;
      bestY = otherCenterY - target.height / 2;
      snappedY = true;
      guides.push({
        type: 'horizontal',
        position: otherCenterY,
        start: Math.min(target.x, other.x),
        end: Math.max(targetRight, otherRight),
      });
    }
  }

  return {
    x: bestX,
    y: bestY,
    guides,
    snappedX,
    snappedY,
  };
}
