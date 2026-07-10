import { useState } from 'react';
import { SHORTCUTS } from '../shortcuts';
import styles from './ShortcutsHelp.module.css';

export default function ShortcutsHelp() {
  const [open, setOpen] = useState(true);
  return (
    <div className={styles.wrap}>
      <button
        className={styles.toggle}
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
      >
        <span>キーボードショートカット</span>
        <span className={styles.chevron}>{open ? '▾' : '▸'}</span>
      </button>
      {open && (
        <ul className={styles.list}>
          {SHORTCUTS.map((s) => (
            <li key={s.label} className={styles.row}>
              <span className={styles.keys}>
                {s.keys.map((k, i) => (
                  <span key={k}>
                    {i > 0 && <span className={styles.plus}>+</span>}
                    <kbd>{k}</kbd>
                  </span>
                ))}
              </span>
              <span className={styles.label}>{s.label}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
