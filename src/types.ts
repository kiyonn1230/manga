// アプリ全体で共有する型。段階2以降の拡張もここに追記していく。

/** 読み込み済みの1枚の画像。ImageBitmap を保持して drawImage を高速化する。 */
export interface LoadedImage {
  bitmap: ImageBitmap;
  width: number;
  height: number;
  name: string;
}

/** キャンバスのビュー状態(ズーム/パン)。反転は表示のみなので別管理。 */
export interface ViewState {
  scale: number;
  offsetX: number;
  offsetY: number;
}

/** ビュー操作の外部トリガ(パネルのボタンやショートカットから発火)。 */
export type ViewCommand =
  | { type: 'fit'; nonce: number }
  | { type: 'actual'; nonce: number };
