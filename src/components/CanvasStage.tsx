import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import type { LoadedImage, ViewCommand, ViewState } from '../types';
import { actualSizeView, fitView, zoomAt } from '../canvas/viewMath';
import styles from './CanvasStage.module.css';

interface CanvasStageProps {
  image: LoadedImage | null;
  flipH: boolean;
  command: ViewCommand | null;
  onScaleChange: (scale: number) => void;
  onFileDropped: (file: File) => void;
  onPickFile: () => void;
}

const WHEEL_ZOOM_STEP = 1.0015; // deltaY 1 あたりの倍率(なめらかズーム)

/**
 * 左ペインの大きなキャンバス。ズーム/パン/左右反転を担う。
 * パフォーマンスのため、ビュー状態は ref に持ち、dirty フラグ + rAF で
 * 必要なときだけ再描画する(パン中に React 再レンダを起こさない)。
 */
export default function CanvasStage({
  image,
  flipH,
  command,
  onScaleChange,
  onFileDropped,
  onPickFile,
}: CanvasStageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const viewRef = useRef<ViewState>({ scale: 1, offsetX: 0, offsetY: 0 });
  const sizeRef = useRef({ w: 0, h: 0, dpr: 1 });
  const flipRef = useRef(flipH);
  const imageRef = useRef<LoadedImage | null>(image);
  const frameRef = useRef<number | null>(null);
  const lastReportedScale = useRef<number>(-1);

  // ドラッグ/パン状態。
  const spaceHeld = useRef(false);
  const panning = useRef(false);
  const panStart = useRef({ x: 0, y: 0, ox: 0, oy: 0 });

  const [dragOver, setDragOver] = useState(false);
  const [cursor, setCursor] = useState<'default' | 'grab' | 'grabbing'>(
    'default',
  );

  flipRef.current = flipH;
  imageRef.current = image;

  // ---- 描画 ------------------------------------------------------------
  const render = useCallback(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    const { dpr } = sizeRef.current;
    const img = imageRef.current;

    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!img) return;

    const v = viewRef.current;
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.scale(dpr, dpr); // 以降は CSS px で扱う
    ctx.translate(v.offsetX, v.offsetY);
    ctx.scale(v.scale, v.scale);
    if (flipRef.current) {
      // 画像自身の縦中心線で左右反転(表示のみ。元データは不変)。
      ctx.translate(img.width, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(img.bitmap, 0, 0);
  }, []);

  const scheduleRender = useCallback(() => {
    if (frameRef.current != null) return;
    frameRef.current = requestAnimationFrame(() => {
      frameRef.current = null;
      render();
      const s = viewRef.current.scale;
      if (s !== lastReportedScale.current) {
        lastReportedScale.current = s;
        onScaleChange(s);
      }
    });
  }, [render, onScaleChange]);

  // ---- キャンバスサイズ同期(dpr 対応 + ResizeObserver)---------------
  const syncSize = useCallback(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const rect = container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const w = Math.max(1, Math.floor(rect.width));
    const h = Math.max(1, Math.floor(rect.height));
    sizeRef.current = { w, h, dpr };
    canvas.width = Math.floor(w * dpr);
    canvas.height = Math.floor(h * dpr);
    canvas.style.width = `${w}px`;
    canvas.style.height = `${h}px`;
    scheduleRender();
  }, [scheduleRender]);

  useLayoutEffect(() => {
    syncSize();
    const ro = new ResizeObserver(() => syncSize());
    if (containerRef.current) ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, [syncSize]);

  // 反転トグル時は再描画するだけ。
  useEffect(() => {
    scheduleRender();
  }, [flipH, scheduleRender]);

  // ---- 新しい画像を読み込んだら fit --------------------------------------
  useEffect(() => {
    if (!image) {
      scheduleRender();
      return;
    }
    const { w, h } = sizeRef.current;
    viewRef.current = fitView(image.width, image.height, w, h);
    lastReportedScale.current = -1;
    scheduleRender();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [image]);

  // ---- 外部コマンド(fit / actual)-------------------------------------
  useEffect(() => {
    if (!command || !image) return;
    const { w, h } = sizeRef.current;
    if (command.type === 'fit') {
      viewRef.current = fitView(image.width, image.height, w, h);
    } else {
      viewRef.current = actualSizeView(image.width, image.height, w, h);
    }
    scheduleRender();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [command]);

  // ---- ホイールズーム(カーソル固定)-----------------------------------
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (e: WheelEvent) => {
      if (!imageRef.current) return;
      e.preventDefault();
      const rect = canvas.getBoundingClientRect();
      const sx = e.clientX - rect.left;
      const sy = e.clientY - rect.top;
      // トラックパッドのピンチや行スクロールを吸収して倍率化。
      const factor = Math.pow(WHEEL_ZOOM_STEP, -e.deltaY);
      viewRef.current = zoomAt(viewRef.current, sx, sy, factor);
      scheduleRender();
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, [scheduleRender]);

  // ---- スペースキーでパンモード -----------------------------------------
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && !isTypingTarget(e.target)) {
        if (!spaceHeld.current) {
          spaceHeld.current = true;
          if (!panning.current) setCursor('grab');
        }
        e.preventDefault();
      }
    };
    const onKeyUp = (e: KeyboardEvent) => {
      if (e.code === 'Space') {
        spaceHeld.current = false;
        if (!panning.current) setCursor('default');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // ---- パン(スペース+ドラッグ / 中ボタンドラッグ)----------------------
  const onPointerDown = (e: React.PointerEvent) => {
    if (!image) return;
    const usePan = spaceHeld.current || e.button === 1;
    if (!usePan) return;
    e.preventDefault();
    panning.current = true;
    setCursor('grabbing');
    panStart.current = {
      x: e.clientX,
      y: e.clientY,
      ox: viewRef.current.offsetX,
      oy: viewRef.current.offsetY,
    };
    (e.target as Element).setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!panning.current) return;
    const dx = e.clientX - panStart.current.x;
    const dy = e.clientY - panStart.current.y;
    viewRef.current = {
      ...viewRef.current,
      offsetX: panStart.current.ox + dx,
      offsetY: panStart.current.oy + dy,
    };
    scheduleRender();
  };

  const endPan = (e: React.PointerEvent) => {
    if (!panning.current) return;
    panning.current = false;
    setCursor(spaceHeld.current ? 'grab' : 'default');
    try {
      (e.target as Element).releasePointerCapture(e.pointerId);
    } catch {
      /* no-op */
    }
  };

  // ---- ドラッグ&ドロップ ------------------------------------------------
  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileDropped(file);
  };

  return (
    <div
      ref={containerRef}
      className={styles.stage}
      style={{ cursor }}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endPan}
      onPointerCancel={endPan}
      onDragOver={(e) => {
        e.preventDefault();
        setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={onDrop}
    >
      <canvas ref={canvasRef} className={styles.canvas} />
      {!image && (
        <div className={styles.empty} onClick={onPickFile}>
          <div className={styles.emptyInner}>
            <div className={styles.emptyIcon}>🖼️</div>
            <p>
              画像をここにドラッグ&ドロップ
              <br />
              またはクリックしてファイルを選択
            </p>
          </div>
        </div>
      )}
      {dragOver && image && <div className={styles.dropHint}>ドロップで差し替え</div>}
    </div>
  );
}

function isTypingTarget(target: EventTarget | null): boolean {
  const el = target as HTMLElement | null;
  if (!el) return false;
  const tag = el.tagName;
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    el.isContentEditable
  );
}
