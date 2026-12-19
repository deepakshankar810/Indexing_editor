import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Dna,
  Terminal,
  BookOpen,
  Download,
  Upload,
  AlertCircle,
  Sun,
  Moon,
  Undo2,
  Redo2,
  History,
  Check,
} from 'lucide-react';
import { HistoryState, HistoryEntry } from '../types';

interface NavbarProps {
  activeTab: 'setup' | 'bulk' | 'grid';
  setActiveTab: (tab: 'setup' | 'bulk' | 'grid') => void;
  onOpenColabModal: () => void;
  onOpenRulesModal: () => void;
  onExportCSV: () => void;
  onImportCSV: (file: File) => void;
  totalSequences: number;
  invalidDECount: number;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  history: HistoryState;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onJumpToHistory: (entryId: number) => void;
  onClearHistory: () => void;
}

const formatTime = (timestamp: number): string => {
  try {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    });
  } catch {
    return '';
  }
};

const KIND_LABELS: Record<HistoryEntry['kind'], string> = {
  bulk: 'Bulk',
  grid: 'Grid',
  cell: 'Cell',
  init: 'Init',
};

export const Navbar: React.FC<NavbarProps> = ({
  activeTab,
  setActiveTab,
  onOpenColabModal,
  onOpenRulesModal,
  onExportCSV,
  onImportCSV,
  totalSequences,
  invalidDECount,
  theme,
  onToggleTheme,
  history,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onJumpToHistory,
  onClearHistory,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const historyMenuRef = useRef<HTMLDivElement>(null);
  const [isHistoryOpen, setIsHistoryOpen] = useState(false);
  const [historyFilter, setHistoryFilter] = useState<'all' | 'bulk'>('all');

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImportCSV(e.target.files[0]);
      e.target.value = '';
    }
  };

  useEffect(() => {
    if (!isHistoryOpen) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (historyMenuRef.current && !historyMenuRef.current.contains(event.target as Node)) {
        setIsHistoryOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsHistoryOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isHistoryOpen]);

  const totalHistorySteps = history.past.length + history.future.length;

  // Build newest-first timeline with position markers ('future' | 'present' | 'past')
  const timelineItems = useMemo(() => {
    const ordered: { entry: HistoryEntry; position: 'future' | 'present' | 'past' }[] = [
      ...[...history.future].reverse().map((entry) => ({ entry, position: 'future' as const })),
      { entry: history.present, position: 'present' as const },
      ...[...history.past].reverse().map((entry) => ({ entry, position: 'past' as const })),
    ];

    if (historyFilter === 'bulk') {
      return ordered.filter(
        (item) => item.position === 'present' || item.entry.kind === 'bulk' || item.entry.kind === 'init'
      );
    }
    return ordered;
  }, [history, historyFilter]);

  const navItems: { id: 'setup' | 'bulk' | 'grid'; label: string; count?: number; warn?: boolean }[] = [
    { id: 'setup', label: 'Setup' },
    { id: 'bulk', label: 'Bulk Editor' },
    { id: 'grid', label: 'Master Grid', count: totalSequences, warn: invalidDECount > 0 },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0e121a]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/90 text-slate-900 dark:text-slate-100 transition-colors duration-150">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-3 sm:gap-4">
          {/* Left: Clean Brand Lockup & Desktop Tabs */}
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('bulk')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer text-left focus:outline-none"
            >
              <Dna className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="font-semibold text-[15px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Clarivate Geneseq
              </span>
            </button>

            <nav className="hidden md:flex items-center h-14 gap-1" aria-label="Workspace views">
              {navItems.map((item) => {
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveTab(item.id)}
                    className={`relative h-14 px-3 inline-flex items-center gap-2 text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                      isActive
                        ? 'text-slate-950 dark:text-white'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    <span>{item.label}</span>
                    {typeof item.count === 'number' && (
                      <span
                        className={`text-xs font-mono tabular-nums ${
                          isActive
                            ? 'text-blue-600 dark:text-blue-400 font-semibold'
                            : 'text-slate-400 dark:text-slate-500'
                        }`}
                      >
                        {item.count}
                      </span>
                    )}
                    {item.warn && (
                      <span
                        title={`${invalidDECount} sequences exceed 72-char DE limit`}
                        className="inline-flex items-center text-amber-600 dark:text-amber-400"
                      >
                        <AlertCircle className="w-3.5 h-3.5" />
                      </span>
                    )}
                    {isActive && (
                      <span className="absolute inset-x-2 bottom-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-t-full" />
                    )}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Right: Undo/Redo/History + Quiet Utility Controls + Export CTA */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
            />

            {/* Undo / Redo / History Controls */}
            <div className="relative flex items-center gap-0.5" ref={historyMenuRef}>
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                title={canUndo ? `Undo: ${history.present.label} (Ctrl+Z)` : 'Nothing to undo (Ctrl+Z)'}
                aria-label="Undo"
                className={`inline-flex items-center justify-center h-8 w-8 rounded-md transition-colors shrink-0 ${
                  canUndo
                    ? 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer'
                    : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                }`}
              >
                <Undo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                title={canRedo ? `Redo: ${history.future[0]?.label} (Ctrl+Y)` : 'Nothing to redo (Ctrl+Y)'}
                aria-label="Redo"
                className={`inline-flex items-center justify-center h-8 w-8 rounded-md transition-colors shrink-0 ${
                  canRedo
                    ? 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 cursor-pointer'
                    : 'text-slate-300 dark:text-slate-700 cursor-not-allowed'
                }`}
              >
                <Redo2 className="w-4 h-4" />
              </button>

              <button
                type="button"
                onClick={() => setIsHistoryOpen((prev) => !prev)}
                title="View edit history timeline"
                aria-label="Edit history"
                aria-expanded={isHistoryOpen}
                className={`inline-flex items-center gap-1 h-8 px-2 rounded-md text-xs font-medium transition-colors shrink-0 cursor-pointer ${
                  isHistoryOpen
                    ? 'bg-slate-100 dark:bg-slate-800 text-slate-950 dark:text-white'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80'
                }`}
              >
                <History className="w-4 h-4" />
                {history.past.length > 0 && (
                  <span className="font-mono tabular-nums text-[11px] text-slate-500 dark:text-slate-400 hidden sm:inline">
                    {history.past.length}
                  </span>
                )}
              </button>

              {/* Clickable History List Popover */}
              {isHistoryOpen && (
                <div className="absolute right-0 top-full mt-2 w-80 max-w-[calc(100vw-2rem)] bg-white dark:bg-[#141923] border border-slate-200 dark:border-slate-800 rounded-lg shadow-xl overflow-hidden z-50">
                  {/* Popover Header */}
                  <div className="px-3.5 py-2.5 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-[#0e131c]">
                    <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                      Edit History
                    </span>

                    <div className="flex items-center gap-2">
                      <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#111620] p-0.5 text-[11px]">
                        <button
                          type="button"
                          onClick={() => setHistoryFilter('all')}
                          className={`px-2 py-0.5 rounded-sm font-medium transition-colors cursor-pointer ${
                            historyFilter === 'all'
                              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          All
                        </button>
                        <button
                          type="button"
                          onClick={() => setHistoryFilter('bulk')}
                          className={`px-2 py-0.5 rounded-sm font-medium transition-colors cursor-pointer ${
                            historyFilter === 'bulk'
                              ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                              : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                          }`}
                        >
                          Bulk
                        </button>
                      </div>

                      {totalHistorySteps > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onClearHistory();
                            setIsHistoryOpen(false);
                          }}
                          className="text-[11px] font-medium text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Timeline Entries */}
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/70">
                    {totalHistorySteps === 0 ? (
                      <div className="px-4 py-6 text-center text-xs text-slate-500 dark:text-slate-400">
                        No history yet. Bulk updates, grid actions, and inline edits will appear here.
                      </div>
                    ) : (
                      timelineItems.map(({ entry, position }) => {
                        const isPresent = position === 'present';
                        const isFuture = position === 'future';
                        return (
                          <button
                            key={entry.id}
                            type="button"
                            onClick={() => {
                              if (!isPresent) {
                                onJumpToHistory(entry.id);
                              }
                              setIsHistoryOpen(false);
                            }}
                            className={`w-full text-left px-3.5 py-2.5 flex items-start justify-between gap-3 transition-colors cursor-pointer ${
                              isPresent
                                ? 'bg-blue-50/70 dark:bg-blue-950/35'
                                : isFuture
                                ? 'opacity-60 hover:opacity-100 hover:bg-slate-50 dark:hover:bg-slate-800/50'
                                : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5">
                                {isPresent && (
                                  <Check className="w-3 h-3 text-blue-600 dark:text-blue-400 shrink-0" />
                                )}
                                <span
                                  className={`text-xs truncate ${
                                    isPresent
                                      ? 'font-semibold text-slate-950 dark:text-white'
                                      : 'font-medium text-slate-800 dark:text-slate-200'
                                  }`}
                                >
                                  {entry.label}
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                                <span className="font-mono text-[10px] uppercase tracking-wide text-slate-400 dark:text-slate-500">
                                  {KIND_LABELS[entry.kind]}
                                </span>
                                {entry.detail && (
                                  <>
                                    <span aria-hidden="true">&middot;</span>
                                    <span className="truncate">{entry.detail}</span>
                                  </>
                                )}
                              </div>
                            </div>

                            <div className="text-right shrink-0">
                              <div className="text-[10px] font-mono tabular-nums text-slate-400 dark:text-slate-500">
                                {formatTime(entry.timestamp)}
                              </div>
                              {isPresent && (
                                <div className="text-[10px] font-medium text-blue-600 dark:text-blue-400 mt-0.5">
                                  Current
                                </div>
                              )}
                              {isFuture && (
                                <div className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                                  Redo
                                </div>
                              )}
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>

                  {/* Popover Footer */}
                  <div className="px-3.5 py-2 border-t border-slate-200/80 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0e131c] flex items-center justify-between text-[11px] text-slate-500 dark:text-slate-400">
                    <span className="font-mono">Ctrl+Z / Ctrl+Y</span>
                    <span className="tabular-nums">
                      {history.past.length} undo &middot; {history.future.length} redo
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5" aria-hidden="true" />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="Import sequence CSV"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden lg:inline">Import</span>
            </button>

            <button
              type="button"
              onClick={onOpenColabModal}
              title="Google Colab Python script"
              className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Terminal className="w-3.5 h-3.5 text-slate-500 dark:text-slate-400" />
              <span className="hidden lg:inline">Colab</span>
            </button>

            <button
              type="button"
              onClick={onOpenRulesModal}
              title="Geneseq indexing guidelines"
              aria-label="Geneseq indexing guidelines"
              className="inline-flex items-center justify-center h-8 w-8 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors shrink-0 cursor-pointer"
            >
              <BookOpen className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center h-8 w-8 rounded-md text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4 text-slate-300" />
              ) : (
                <Moon className="w-4 h-4 text-slate-600" />
              )}
            </button>

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-0.5 hidden sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Export CSV</span>
            </button>
          </div>
        </div>

        {/* Mobile Navigation Strip (below md) */}
        <nav
          className="flex md:hidden items-center gap-1 -mx-1 border-t border-slate-100 dark:border-slate-800/80 overflow-x-auto"
          aria-label="Workspace views mobile"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative py-2.5 px-3 inline-flex items-center gap-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  isActive
                    ? 'text-slate-950 dark:text-white'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                <span>{item.label}</span>
                {typeof item.count === 'number' && (
                  <span
                    className={`font-mono tabular-nums ${
                      isActive ? 'text-blue-600 dark:text-blue-400 font-semibold' : 'text-slate-400 dark:text-slate-500'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
                {item.warn && <AlertCircle className="w-3 h-3 text-amber-600 dark:text-amber-400" />}
                {isActive && (
                  <span className="absolute inset-x-2 bottom-0 h-0.5 bg-blue-600 dark:bg-blue-400 rounded-t-full" />
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
