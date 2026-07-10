import type { LoadedImage } from '../types';
import ThumbnailPreview from './ThumbnailPreview';
import ShortcutsHelp from './ShortcutsHelp';
import styles from './ControlPanel.module.css';

interface ControlPanelProps {
  image: LoadedImage | null;
  scale: number;
  flipH: boolean;
  loading: boolean;
  error: string | null;
  onPickFile: () => void;
  onToggleFlip: () => void;
  onFit: () => void;
  onActual: () => void;
}

export default function ControlPanel({
  image,
  scale,
  flipH,
  loading,
  error,
  onPickFile,
  onToggleFlip,
  onFit,
  onActual,
}: ControlPanelProps) {
  return (
    <aside className={styles.panel}>
      <header className={styles.header}>
        <h1 className={styles.title}>KomaCheck</h1>
        <p className={styles.subtitle}>作画チェック支援ツール</p>
      </header>

      <section className={styles.section}>
        <button className={styles.primary} onClick={onPickFile}>
          {image ? '画像を差し替える' : '画像を開く'}
        </button>
        {loading && <p className={styles.dim}>読み込み中…</p>}
        {error && <p className={styles.error}>{error}</p>}
        {image && (
          <dl className={styles.meta}>
            <div>
              <dt>ファイル</dt>
              <dd title={image.name}>{image.name}</dd>
            </div>
            <div>
              <dt>サイズ</dt>
              <dd>
                {image.width}×{image.height}px
              </dd>
            </div>
          </dl>
        )}
      </section>

      <section className={styles.section}>
        <div className={styles.rowLabel}>表示</div>
        <div className={styles.zoomRow}>
          <span className={styles.zoomValue}>
            {image ? `${Math.round(scale * 100)}%` : '—'}
          </span>
          <button onClick={onFit} disabled={!image} title="全体表示 (0)">
            フィット
          </button>
          <button onClick={onActual} disabled={!image} title="原寸表示 (1)">
            100%
          </button>
        </div>
        <button
          className={flipH ? 'active' : ''}
          onClick={onToggleFlip}
          disabled={!image}
          title="左右反転 (F)"
          style={{ width: '100%', marginTop: 8 }}
        >
          左右反転 {flipH ? 'ON' : 'OFF'}
        </button>
        <p className={styles.dim} style={{ marginTop: 6 }}>
          反転は表示のみ。元画像とファイルは変更されません。
        </p>
      </section>

      <section className={styles.section}>
        <ThumbnailPreview image={image} />
      </section>

      <div className={styles.spacer} />

      <section className={styles.section}>
        <ShortcutsHelp />
      </section>
    </aside>
  );
}
