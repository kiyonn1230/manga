import { useCallback, useEffect, useRef, useState } from 'react';
import type { LoadedImage } from '../types';

const ACCEPTED = /^image\//;

interface UseImageLoaderResult {
  image: LoadedImage | null;
  loading: boolean;
  error: string | null;
  /** File を読み込んで ImageBitmap に変換する。 */
  loadFile: (file: File) => Promise<void>;
  clear: () => void;
}

/**
 * 画像ファイルを ImageBitmap にデコードして保持する。
 * 外部ライブラリは使わず createImageBitmap のみを使用する。
 * 差し替え時に古い bitmap を close() して GPU メモリを解放する。
 */
export function useImageLoader(): UseImageLoaderResult {
  const [image, setImage] = useState<LoadedImage | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const currentBitmap = useRef<ImageBitmap | null>(null);

  const loadFile = useCallback(async (file: File) => {
    if (!ACCEPTED.test(file.type)) {
      setError(`画像ファイルではありません: ${file.name}`);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      // imageOrientation: EXIF の向きを尊重して展開する。
      const bitmap = await createImageBitmap(file, {
        imageOrientation: 'from-image',
      });
      currentBitmap.current?.close();
      currentBitmap.current = bitmap;
      setImage({
        bitmap,
        width: bitmap.width,
        height: bitmap.height,
        name: file.name,
      });
    } catch (e) {
      setError(`読み込みに失敗しました: ${(e as Error).message}`);
    } finally {
      setLoading(false);
    }
  }, []);

  const clear = useCallback(() => {
    currentBitmap.current?.close();
    currentBitmap.current = null;
    setImage(null);
    setError(null);
  }, []);

  // アンマウント時に bitmap を解放。
  useEffect(() => {
    return () => {
      currentBitmap.current?.close();
      currentBitmap.current = null;
    };
  }, []);

  return { image, loading, error, loadFile, clear };
}
