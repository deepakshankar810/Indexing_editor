import React, { useState, useMemo, useEffect, useRef, useCallback } from 'react';
import { Navbar } from './components/Navbar';
import { SetupTab } from './components/SetupTab';
import { BulkEditorTab } from './components/BulkEditorTab';
import { MasterGridTab } from './components/MasterGridTab';
import { ColabScriptModal } from './components/ColabScriptModal';
import { GeneseqRulesModal } from './components/GeneseqRulesModal';
import {
  SequenceRow,
  BulkEditState,
  TermEntry,
  HistoryActionKind,
  HistoryEntry,
  HistoryState,
} from './types';
import { createDefaultTermMap, ALLOWED_TECH_IN_SSKW } from './data/defaultThesaurus';
import {
  createInitialRows,
  applyBulkEditsToRows,
  exportToCSV,
  parseClarivateCSV,
  parseSequenceIds,
} from './utils/sequenceProcessor';
import { CheckCircle2, AlertTriangle, Info, Undo2 } from 'lucide-react';

const MAX_HISTORY_STEPS = 40;

const cloneRows = (rows: SequenceRow[]): SequenceRow[] => rows.map((r) => ({ ...r }));

const getInitialBulkState = (): BulkEditState => ({
  targetRange: 'all',
  sequenceType: '',
  moleculeType: '',
  refLocType: 'Skip',
  refLocNum: '',
  physLocType: 'Skip',
  physLocVal: '',
  organismListText: '',
  organismTypes: [],
  diseaseKeywords: [],
  includeDiseaseActivity: true,
  techKeywords: [],
  ssKeywords: [],
  geneKeywords: [],
  proteinKeywords: [],
  uncatKeywords: [],
  keepOriginalSS: true,
  deBase: '',
  commentsBase: '',
});

interface ToastState {
  text: string;
  type: 'success' | 'warn' | 'info';
  canUndo?: boolean;
}

export default function App() {
  const [activeTab, setActiveTab] = useState<'setup' | 'bulk' | 'grid'>('bulk');
  const [numSequences, setNumSequences] = useState<number>(10);
  const [termMap, setTermMap] = useState<Map<string, TermEntry>>(() => createDefaultTermMap());
  const [bulkState, setBulkState] = useState<BulkEditState>(getInitialBulkState());

  // Monotonic ID generator for history checkpoints
  const historyIdRef = useRef<number>(1);
  const nextHistoryId = () => {
    historyIdRef.current += 1;
    return historyIdRef.current;
  };

  // Undo / Redo History Stack
  const [history, setHistory] = useState<HistoryState>(() => ({
    past: [],
    present: {
      id: 1,
      label: 'Initial workspace',
      detail: '10 sequences',
      kind: 'init',
      timestamp: Date.now(),
      rows: createInitialRows(10),
    },
    future: [],
  }));

  const rows = history.present.rows;
  const canUndo = history.past.length > 0;
  const canRedo = history.future.length > 0;

  // Switchable Theme (Dark by default, toggles to Light)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    const saved = localStorage.getItem('clarivate_theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return 'dark';
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.remove('dark');
      root.classList.add('light');
    }
    localStorage.setItem('clarivate_theme', theme);
  }, [theme]);

  const toggleTheme = () => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  };

  // Modals
  const [isColabModalOpen, setIsColabModalOpen] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);

  // Toast notification with managed timeout
  const [toastMessage, setToastMessage] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = useCallback(
    (text: string, type: 'success' | 'warn' | 'info' = 'success', options?: { canUndo?: boolean }) => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
      setToastMessage({ text, type, canUndo: options?.canUndo });
      toastTimerRef.current = window.setTimeout(
        () => {
          setToastMessage(null);
          toastTimerRef.current = null;
        },
        options?.canUndo ? 5000 : 3500
      );
    },
    []
  );

  useEffect(() => {
    return () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  // Commit a full immutable snapshot onto the history stack
  const commitSnapshot = useCallback(
    (nextRows: SequenceRow[], meta: { kind: HistoryActionKind; label: string; detail?: string }) => {
      const entryId = nextHistoryId();
      const snapshotRows = cloneRows(nextRows);
      setHistory((prev) => {
        const nextPast = [...prev.past, prev.present].slice(-MAX_HISTORY_STEPS);
        const nextPresent: HistoryEntry = {
          id: entryId,
          kind: meta.kind,
          label: meta.label,
          detail: meta.detail,
          timestamp: Date.now(),
          rows: snapshotRows,
        };
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
    },
    []
  );

  // Live cell update (zero-lag typing before blur commits the snapshot)
  const handleLiveRowUpdate = useCallback((updater: (prevRows: SequenceRow[]) => SequenceRow[]) => {
    setHistory((prev) => ({
      ...prev,
      present: {
        ...prev.present,
        rows: updater(prev.present.rows),
      },
    }));
  }, []);

  // Commit coalesced inline cell edit on blur/commit
  const handleCommitCellEdit = useCallback(
    (beforeRows: SequenceRow[], meta: { label: string; detail?: string }) => {
      const entryId = nextHistoryId();
      const capturedBefore = cloneRows(beforeRows);
      setHistory((prev) => {
        const previousCheckpoint: HistoryEntry = {
          ...prev.present,
          rows: capturedBefore,
        };
        const nextPast = [...prev.past, previousCheckpoint].slice(-MAX_HISTORY_STEPS);
        const nextPresent: HistoryEntry = {
          id: entryId,
          kind: 'cell',
          label: meta.label,
          detail: meta.detail,
          timestamp: Date.now(),
          rows: cloneRows(prev.present.rows),
        };
        return {
          past: nextPast,
          present: nextPresent,
          future: [],
        };
      });
    },
    []
  );

  // Undo one step
  const handleUndo = useCallback(() => {
    setHistory((prev) => {
      if (prev.past.length === 0) return prev;
      const previous = prev.past[prev.past.length - 1];
      const nextPast = prev.past.slice(0, -1);
      const undoneLabel = prev.present.label;
      window.setTimeout(() => {
        showToast(`Reverted: ${undoneLabel}`, 'info');
      }, 0);
      if (previous.rows.length > 0) {
        setNumSequences(previous.rows.length);
      }
      return {
        past: nextPast,
        present: previous,
        future: [prev.present, ...prev.future],
      };
    });
  }, [showToast]);

  // Redo one step
  const handleRedo = useCallback(() => {
    setHistory((prev) => {
      if (prev.future.length === 0) return prev;
      const next = prev.future[0];
      const nextFuture = prev.future.slice(1);
      window.setTimeout(() => {
        showToast(`Restored: ${next.label}`, 'info');
      }, 0);
      if (next.rows.length > 0) {
        setNumSequences(next.rows.length);
      }
      return {
        past: [...prev.past, prev.present].slice(-MAX_HISTORY_STEPS),
        present: next,
        future: nextFuture,
      };
    });
  }, [showToast]);

  // Jump directly to any checkpoint in the history dropdown
  const handleJumpToHistory = useCallback(
    (targetId: number) => {
      setHistory((prev) => {
        if (prev.present.id === targetId) return prev;
        const timeline = [...prev.past, prev.present, ...prev.future];
        const targetIndex = timeline.findIndex((entry) => entry.id === targetId);
        if (targetIndex === -1) return prev;

        const targetEntry = timeline[targetIndex];
        window.setTimeout(() => {
          showToast(`Jumped to: ${targetEntry.label}`, 'info');
        }, 0);
        if (targetEntry.rows.length > 0) {
          setNumSequences(targetEntry.rows.length);
        }
        return {
          past: timeline.slice(0, targetIndex),
          present: targetEntry,
          future: timeline.slice(targetIndex + 1),
        };
      });
    },
    [showToast]
  );

  // Clear history stack while preserving current grid state
  const handleClearHistory = useCallback(() => {
    setHistory((prev) => ({
      past: [],
      present: prev.present,
      future: [],
    }));
    showToast('Edit history cleared.', 'info');
  }, [showToast]);

  // Global keyboard shortcuts (Ctrl/Cmd+Z for Undo, Ctrl/Cmd+Shift+Z or Ctrl+Y for Redo)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!(e.metaKey || e.ctrlKey) || e.altKey) return;

      const target = e.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable) {
          return;
        }
      }

      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        if (canUndo) {
          e.preventDefault();
          handleUndo();
        }
      } else if ((key === 'z' && e.shiftKey) || key === 'y') {
        if (canRedo) {
          e.preventDefault();
          handleRedo();
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [canUndo, canRedo, handleUndo, handleRedo]);

  // Dropdown choices from termMap
  const dropdownChoices = useMemo(() => {
    const diseaseSet = new Set<string>();
    const techSet = new Set<string>();
    const ssSet = new Set<string>();
    const geneSet = new Set<string>();
    const proteinSet = new Set<string>();
    const uncatSet = new Set<string>();

    for (const entry of termMap.values()) {
      if (entry.categories.has('Disease')) diseaseSet.add(entry.original);
      if (entry.categories.has('Tech')) techSet.add(entry.original);
      if (entry.categories.has('SS')) ssSet.add(entry.original);
      if (entry.categories.has('Gene')) geneSet.add(entry.original);
      if (entry.categories.has('Protein')) proteinSet.add(entry.original);
      if (entry.categories.has('Uncategorised')) uncatSet.add(entry.original);
    }

    // Clarivate Rule: Allowed antibody/structural tech terms with '@' in SSKW
    for (const term of ALLOWED_TECH_IN_SSKW) {
      ssSet.add('@' + term);
    }

    return {
      Disease: Array.from(diseaseSet).sort(),
      Tech: Array.from(techSet).sort(),
      SS: Array.from(ssSet).sort(),
      Gene: Array.from(geneSet).sort(),
      Protein: Array.from(proteinSet).sort(),
      Uncategorised: Array.from(uncatSet).sort(),
    };
  }, [termMap]);

  const invalidDECount = useMemo(() => {
    return rows.filter((r) => r.deLine && r.deLine.length > 72).length;
  }, [rows]);

  // Grid initialization (from Setup)
  const handleInitializeGrid = (count: number) => {
    const newRows = createInitialRows(count);
    commitSnapshot(newRows, {
      kind: 'grid',
      label: `Initialize ${count} sequences`,
      detail: `Seq 1–${count}`,
    });
    setNumSequences(count);
    showToast(`Initialized master grid with ${count} sequence rows.`, 'success', { canUndo: true });
    setActiveTab('bulk');
  };

  // Quick re-initialization from Master Grid empty state (stays on grid)
  const handleQuickInitFromGrid = (count: number) => {
    const newRows = createInitialRows(count);
    commitSnapshot(newRows, {
      kind: 'grid',
      label: `Initialize ${count} sequences`,
      detail: `Seq 1–${count}`,
    });
    setNumSequences(count);
    showToast(`Initialized ${count} sequence rows.`, 'success', { canUndo: true });
  };

  // Add single sequence row in Master Grid
  const handleAddRow = () => {
    const nextId = rows.length > 0 ? Math.max(...rows.map((r) => r.id)) + 1 : 1;
    const newRow: SequenceRow = {
      id: nextId,
      sequence: `Seq ${nextId}`,
      sequenceStatus: 'Valid',
      sequenceType: '',
      moleculeType: '',
      sequenceLocationType: '',
      sequenceLocation: `SeqID ${nextId}`,
      diseaseKeywords: '',
      sequenceSpecificKeywords: '',
      technologyFocusKeywords: '',
      deLine: '',
      comments: '',
      organismName: '',
      organismType: '',
      internalCrossReferences: '',
      externalCrossReferences: '',
      featureKey: '',
      featureStart: '',
      featureStop: '',
      featureQualifier: '',
      featureLocation: '',
    };
    commitSnapshot([...rows, newRow], {
      kind: 'grid',
      label: `Add Seq ${nextId}`,
      detail: `${rows.length + 1} total rows`,
    });
    setNumSequences(rows.length + 1);
  };

  // Apply Bulk Edits
  const handleApplyEdits = () => {
    if (rows.length === 0) {
      showToast('Master grid is empty. Please initialize sequences first.', 'warn');
      return;
    }

    const targetIds = parseSequenceIds(bulkState.targetRange, rows.length);
    const affectedCount = targetIds === 'ALL' ? rows.length : targetIds.size;
    if (affectedCount === 0) {
      showToast('Target sequence range matched 0 rows. Check your range and try again.', 'warn');
      return;
    }

    const updated = applyBulkEditsToRows(rows, bulkState, termMap);

    // Build concise summary of what changed for the history timeline
    const summaryParts: string[] = [];
    if (bulkState.sequenceType) summaryParts.push(bulkState.sequenceType);
    if (bulkState.refLocType !== 'Skip') summaryParts.push(bulkState.refLocType);
    if (bulkState.diseaseKeywords.length > 0) summaryParts.push(`${bulkState.diseaseKeywords.length} disease`);
    if (bulkState.techKeywords.length + bulkState.uncatKeywords.length > 0) {
      summaryParts.push(`${bulkState.techKeywords.length + bulkState.uncatKeywords.length} tech`);
    }
    if (bulkState.ssKeywords.length + bulkState.geneKeywords.length + bulkState.proteinKeywords.length > 0) {
      summaryParts.push(
        `${bulkState.ssKeywords.length + bulkState.geneKeywords.length + bulkState.proteinKeywords.length} SSKW`
      );
    }
    if (bulkState.deBase.trim()) summaryParts.push('DE line');
    if (bulkState.commentsBase.trim()) summaryParts.push('comments');
    if (bulkState.organismListText.trim()) summaryParts.push('organisms');

    const rangeLabel = targetIds === 'ALL' ? `all ${rows.length} rows` : `${affectedCount} rows (${bulkState.targetRange.trim()})`;
    commitSnapshot(updated, {
      kind: 'bulk',
      label: `Bulk apply · ${rangeLabel}`,
      detail: summaryParts.length > 0 ? summaryParts.slice(0, 3).join(', ') : 'Bulk update',
    });

    showToast(`Applied bulk edits to ${rangeLabel}.`, 'success', { canUndo: true });
    setActiveTab('grid');
  };

  // Clear Bulk Editor
  const handleClearEditor = () => {
    setBulkState(getInitialBulkState());
    showToast('Bulk editor fields reset to defaults.', 'info');
  };

  // Clear Master Grid
  const handleClearGrid = () => {
    if (rows.length === 0) return;
    const prevCount = rows.length;
    commitSnapshot([], {
      kind: 'grid',
      label: 'Clear master grid',
      detail: `${prevCount} rows cleared`,
    });
    showToast(`Cleared ${prevCount} sequence rows.`, 'info', { canUndo: true });
  };

  // Export CSV
  const handleExportCSV = () => {
    if (rows.length === 0) {
      showToast('Nothing to export. Initialize or add rows first.', 'warn');
      return;
    }

    if (invalidDECount > 0) {
      showToast(`Warning: ${invalidDECount} sequence(s) have DE lines > 72 characters.`, 'warn');
    }

    const csvContent = exportToCSV(rows);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'Geneseq_Final_Import.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    showToast('Geneseq_Final_Import.csv downloaded successfully.', 'success');
  };

  // Import CSV
  const handleImportCSV = (file: File) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const text = e.target?.result as string;
        const parsed = parseClarivateCSV(text);
        if (parsed.length > 0) {
          commitSnapshot(parsed, {
            kind: 'grid',
            label: `Import ${file.name}`,
            detail: `${parsed.length} sequences`,
          });
          setNumSequences(parsed.length);
          showToast(`Imported ${parsed.length} sequences from ${file.name}.`, 'success', { canUndo: true });
          setActiveTab('grid');
        } else {
          showToast('Could not find sequence data in CSV.', 'warn');
        }
      } catch (err) {
        console.error('Error importing CSV:', err);
        showToast('Failed to parse CSV file.', 'warn');
      }
    };
    reader.readAsText(file);
  };

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b0e14] text-slate-900 dark:text-slate-100 flex flex-col font-sans selection:bg-blue-600 selection:text-white transition-colors duration-150">
      {/* Navigation Bar */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onOpenColabModal={() => setIsColabModalOpen(true)}
        onOpenRulesModal={() => setIsRulesModalOpen(true)}
        onExportCSV={handleExportCSV}
        onImportCSV={handleImportCSV}
        totalSequences={rows.length}
        invalidDECount={invalidDECount}
        theme={theme}
        onToggleTheme={toggleTheme}
        history={history}
        canUndo={canUndo}
        canRedo={canRedo}
        onUndo={handleUndo}
        onRedo={handleRedo}
        onJumpToHistory={handleJumpToHistory}
        onClearHistory={handleClearHistory}
      />

      {/* Toast Notification with Optional Quick-Undo */}
      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 max-w-md">
          <div
            className={`px-3.5 py-2.5 rounded-lg shadow-lg border flex items-center gap-3 text-xs font-medium ${
              toastMessage.type === 'success'
                ? 'bg-white dark:bg-[#141923] border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100'
                : toastMessage.type === 'warn'
                ? 'bg-white dark:bg-[#1a1610] border-amber-300 dark:border-amber-700/70 text-amber-900 dark:text-amber-200'
                : 'bg-white dark:bg-[#141923] border-slate-200 dark:border-slate-700/80 text-slate-800 dark:text-slate-200'
            }`}
          >
            {toastMessage.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            ) : toastMessage.type === 'warn' ? (
              <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            ) : (
              <Info className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
            )}
            <span className="flex-1">{toastMessage.text}</span>
            {toastMessage.canUndo && canUndo && (
              <button
                type="button"
                onClick={handleUndo}
                className="inline-flex items-center gap-1 px-2 py-1 rounded-md text-xs font-semibold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/60 transition-colors shrink-0 cursor-pointer"
              >
                <Undo2 className="w-3.5 h-3.5" />
                <span>Undo</span>
              </button>
            )}
          </div>
        </div>
      )}

      {/* Main Tab Content */}
      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">
        {activeTab === 'setup' && (
          <SetupTab
            termMap={termMap}
            setTermMap={setTermMap}
            numSequences={numSequences}
            setNumSequences={setNumSequences}
            onInitializeGrid={handleInitializeGrid}
            onImportCSV={handleImportCSV}
            onContinueToEditor={() => setActiveTab('bulk')}
            totalSequences={rows.length}
            onGoToGrid={() => setActiveTab('grid')}
          />
        )}

        {activeTab === 'bulk' && (
          <BulkEditorTab
            bulkState={bulkState}
            setBulkState={setBulkState}
            termMap={termMap}
            dropdownChoices={dropdownChoices}
            totalSequences={rows.length}
            onApplyEdits={handleApplyEdits}
            onClearEditor={handleClearEditor}
            onGoToGrid={() => setActiveTab('grid')}
          />
        )}

        {activeTab === 'grid' && (
          <MasterGridTab
            rows={rows}
            onLiveRowUpdate={handleLiveRowUpdate}
            onCommitCellEdit={handleCommitCellEdit}
            onAddRow={handleAddRow}
            onQuickInitRows={handleQuickInitFromGrid}
            onExportCSV={handleExportCSV}
            onClearGrid={handleClearGrid}
            onGoToBulkEditor={() => setActiveTab('bulk')}
          />
        )}
      </main>

      {/* Colab Python Script Modal */}
      <ColabScriptModal
        isOpen={isColabModalOpen}
        onClose={() => setIsColabModalOpen(false)}
      />

      {/* Geneseq Rules Guidelines Modal */}
      <GeneseqRulesModal
        isOpen={isRulesModalOpen}
        onClose={() => setIsRulesModalOpen(false)}
      />
    </div>
  );
}
