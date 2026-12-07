import { useEffect, useRef, useState } from 'react';
import { EXAMPLE_GRAPHS, type ExampleGraph } from '../data/examples';

interface ExamplesMenuProps {
  onSelectExample: (example: ExampleGraph) => void;
}

export function ExamplesMenu({ onSelectExample }: ExamplesMenuProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (e: PointerEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };

    window.addEventListener('pointerdown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('pointerdown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((prev) => !prev)}
        className="inline-flex items-center gap-1 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 px-3 py-1.5 font-medium hover:bg-slate-100 dark:hover:bg-slate-700 cursor-pointer"
      >
        Examples
        <span aria-hidden="true" className="text-[10px] opacity-70">
          ▾
        </span>
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Example graphs"
          className="absolute right-0 z-50 mt-1.5 w-64 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1 shadow-lg"
        >
          {EXAMPLE_GRAPHS.length === 0 ? (
            <p className="px-3 py-2 text-xs text-slate-500 dark:text-slate-400">
              No examples found in <code>examples/</code>.
            </p>
          ) : (
            EXAMPLE_GRAPHS.map((example) => (
              <button
                key={example.key}
                type="button"
                role="menuitem"
                onClick={() => {
                  onSelectExample(example);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs text-slate-800 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <span className="font-medium truncate">{example.name}</span>
                <span className="shrink-0 rounded bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-500 dark:text-slate-400">
                  {example.mode === 'directed' ? '→' : '—'}
                </span>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
