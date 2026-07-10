import { useCallback, useEffect, useRef, useState } from 'react';
import CanvasStage from './components/CanvasStage';
import ControlPanel from './components/ControlPanel';
import { useImageLoader } from './hooks/useImageLoader';
import type { ViewCommand } from './types';
import styles from './App.module.css';

export default function App() {
  const { image, loading, error, loadFile } = useImageLoader();
  const [flipH, setFlipH] = useState(false);
  const [scale, setScale] = useState(1);
  const [command, setCommand] = useState<ViewCommand | null>(null);
  const nonce = useRef(0);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const pickFile = useCallback(() => fileInputRef.current?.click(), []);
  const fit = useCallback(
    () => setCommand({ type: 'fit', nonce: ++nonce.current }),
    [],
  );
  const actual = useCallback(
    () => setCommand({ type: 'actual', nonce: ++nonce.current }),
    [],
  );
  const toggleFlip = useCallback(() => setFlipH((f) => !f), []);

  const onFileInput = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) void loadFile(file);
      e.target.value = ''; // 同じファイルの再選択を許可
    },
    [loadFile],
  );

  // グローバルショートカット(入力欄では無効)。Space/Esc は各コンポーネントが担当。
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (isTypingTarget(e.target) || e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key.toLowerCase()) {
        case 'f':
          toggleFlip();
          break;
        case '0':
          fit();
          break;
        case '1':
          actual();
          break;
        case 'o':
          e.preventDefault();
          pickFile();
          break;
        default:
          return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [toggleFlip, fit, actual, pickFile]);

  return (
    <div className={styles.app}>
      <CanvasStage
        image={image}
        flipH={flipH}
        command={command}
        onScaleChange={setScale}
        onFileDropped={(f) => void loadFile(f)}
        onPickFile={pickFile}
      />
      <ControlPanel
        image={image}
        scale={scale}
        flipH={flipH}
        loading={loading}
        error={error}
        onPickFile={pickFile}
        onToggleFlip={toggleFlip}
        onFit={fit}
        onActual={actual}
      />
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={onFileInput}
      />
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
