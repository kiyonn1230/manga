// キーボードショートカット一覧。パネルに表示し、実際のハンドラと1:1で対応させる。
// 段階が進むごとにここへ追記していく。

export interface ShortcutDef {
  keys: string[]; // 表示用(kbd 単位)
  label: string;
}

export const SHORTCUTS: ShortcutDef[] = [
  { keys: ['F'], label: '左右反転' },
  { keys: ['Space', 'ドラッグ'], label: 'パン(画像を掴んで移動)' },
  { keys: ['ホイール'], label: 'ズーム(カーソル基準)' },
  { keys: ['0'], label: '全体表示(フィット)' },
  { keys: ['1'], label: '原寸表示(100%)' },
  { keys: ['O'], label: 'ファイルを開く' },
  { keys: ['Esc'], label: '拡大プレビューを閉じる' },
];
