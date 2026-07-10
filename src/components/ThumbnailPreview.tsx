import { useEffect, useRef, useState } from 'react';
import type { LoadedImage } from '../types';
import styles from './ThumbnailPreview.module.css';

const RATIOS = [0.5, 0.25, 0.125] as const;
const LABELS: Record<number, string> = {
  0.5: '50%',
  0.25: '25%',
  0.125: '12.5%',
};
// 縮小キャンバスのバッキング上限(巨大画像でのメモリ暴発を防ぐ)。
const MAX_BACKING = 2048;

interface ThumbnailPreviewProps {
  image: LoadedImage | null;
}

/**
 * 原寸に対して 50% / 25% / 12.5% に実解像度で縮小したサムネイルを常時表示。
 * 実際に縮小したピクセルを描くので、線が潰れるかを目視確認できる。
 * クリックで拡大表示。
 */
export default function ThumbnailPreview({ image }: ThumbnailPreviewProps) {
  const [zoomRatio, setZoomRatio] = useState<number | null>(null);

  return (
    <div className={styles.wrap}>
      <div className={styles.heading}>縮小プレビュー</div>
      {!image ? (
        <p className={styles.hint}>画像を読み込むと表示されます</p>
      ) : (
        <div className={styles.grid}>
          {RATIOS.map((r) => (
            <Thumb
              key={r}
              image={image}
              ratio={r}
              onClick={() => setZoomRatio(r)}
            />
          ))}
        </div>
      )}
      {zoomRatio != null && image && (
        <ZoomModal
          image={image}
          ratio={zoomRatio}
          onClose={() => setZoomRatio(null)}
        />
      )}
    </div>
  );
}

function reducedSize(image: LoadedImage, ratio: number) {
  return {
    w: Math.max(1, Math.round(image.width * ratio)),
    h: Math.max(1, Math.round(image.height * ratio)),
  };
}

/** 縮小画像を実解像度で描いて 1:1 のバッキングに保持する。 */
function drawReduced(
  canvas: HTMLCanvasElement,
  image: LoadedImage,
  ratio: number,
) {
  const { w, h } = reducedSize(image, ratio);
  const cap = Math.min(1, MAX_BACKING / Math.max(w, h));
  const bw = Math.max(1, Math.round(w * cap));
  const bh = Math.max(1, Math.round(h * cap));
  canvas.width = bw;
  canvas.height = bh;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.clearRect(0, 0, bw, bh);
  ctx.drawImage(image.bitmap, 0, 0, bw, bh);
}

function Thumb({
  image,
  ratio,
  onClick,
}: {
  image: LoadedImage;
  ratio: number;
  onClick: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawReduced(ref.current, image, ratio);
  }, [image, ratio]);
  const { w, h } = reducedSize(image, ratio);
  return (
    <button className={styles.thumb} onClick={onClick} title="クリックで拡大">
      <div className={styles.thumbCanvasBox}>
        <canvas ref={ref} className={styles.thumbCanvas} />
      </div>
      <div className={styles.thumbLabel}>
        <strong>{LABELS[ratio]}</strong>
        <span>
          {w}×{h}px
        </span>
      </div>
    </button>
  );
}

function ZoomModal({
  image,
  ratio,
  onClose,
}: {
  image: LoadedImage;
  ratio: number;
  onClose: () => void;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    if (ref.current) drawReduced(ref.current, image, ratio);
  }, [image, ratio]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const { w, h } = reducedSize(image, ratio);
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.overlayBar}>
        {LABELS[ratio]} — {w}×{h}px(1:1 表示・クリックで閉じる)
      </div>
      <div className={styles.overlayScroll}>
        {/* CSS で 1:1 のデバイスピクセル表示にして実際の縮小結果を確認 */}
        <canvas ref={ref} className={styles.overlayCanvas} />
      </div>
    </div>
  );
}
