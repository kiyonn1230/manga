import type { ViewState } from '../types';

export const MIN_SCALE = 0.02;
export const MAX_SCALE = 32;

export function clampScale(scale: number): number {
  return Math.min(MAX_SCALE, Math.max(MIN_SCALE, scale));
}

/** 画像をキャンバスに収める(contain)ビューを計算し、中央に配置する。 */
export function fitView(
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number,
  padding = 24,
): ViewState {
  const availW = Math.max(1, viewW - padding * 2);
  const availH = Math.max(1, viewH - padding * 2);
  const scale = clampScale(Math.min(availW / imgW, availH / imgH));
  return {
    scale,
    offsetX: (viewW - imgW * scale) / 2,
    offsetY: (viewH - imgH * scale) / 2,
  };
}

/** 原寸(100%)で中央に配置する。 */
export function actualSizeView(
  imgW: number,
  imgH: number,
  viewW: number,
  viewH: number,
): ViewState {
  return {
    scale: 1,
    offsetX: (viewW - imgW) / 2,
    offsetY: (viewH - imgH) / 2,
  };
}

/**
 * カーソル位置(sx, sy: CSS px)を固定したままズームする。
 * 反転の有無に依存しない(offset/scale のみで完結する)。
 */
export function zoomAt(
  view: ViewState,
  sx: number,
  sy: number,
  factor: number,
): ViewState {
  const newScale = clampScale(view.scale * factor);
  if (newScale === view.scale) return view;
  // カーソル下の「ワールド点」P = (screen - offset) / scale を保つ。
  const px = (sx - view.offsetX) / view.scale;
  const py = (sy - view.offsetY) / view.scale;
  return {
    scale: newScale,
    offsetX: sx - newScale * px,
    offsetY: sy - newScale * py,
  };
}
