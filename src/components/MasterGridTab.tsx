import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  Download,
  Trash2,
  Plus,
  Search,
  AlertTriangle,
  FileSpreadsheet,
  ArrowRight,
  X,
  RefreshCw,
} from 'lucide-react';
import { SequenceRow, CLARIVATE_COLUMNS } from '../types';

interface MasterGridTabProps {
  rows: SequenceRow[];
  onLiveRowUpdate: (updater: (prevRows: SequenceRow[]) => SequenceRow[]) => void;
  onCommitCellEdit: (beforeRows: SequenceRow[], meta: { label: string; detail?: string }) => void;
  onAddRow: () => void;
  onQuickInitRows: (count: number) => void;
  onExportCSV: () => void;
  onClearGrid: () => void;
  onGoToBulkEditor: () => void;
}

interface PendingCellEdit {
  rowId: number;
  sequenceLabel: string;
  columnKey: keyof SequenceRow;
  columnLabel: string;
  initialValue: string;
  beforeRows: SequenceRow[];
}

export const MasterGridTab: React.FC<MasterGridTabProps> = ({
  rows,
  onLiveRowUpdate,
  onCommitCellEdit,
  onAddRow,
  onQuickInitRows,
  onExportCSV,
  onClearGrid,
  onGoToBulkEditor,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterType, setFilterType] = useState<string>('all');
  const [showOnlyDeWarnings, setShowOnlyDeWarnings] = useState<boolean>(false);
  const [isConfirmingClear, setIsConfirmingClear] = useState(false);

  const pendingCellEditRef = useRef<PendingCellEdit | null>(null);
  const latestRowsRef = useRef<SequenceRow[]>(rows);
  latestRowsRef.current = rows;

  const commitPendingCellIfDirty = () => {
    const pending = pendingCellEditRef.current;
    if (!pending) return;
    pendingCellEditRef.current = null;

    const currentRow = latestRowsRef.current.find((r) => r.id === pending.rowId);
    const currentValue = currentRow ? String(currentRow[pending.columnKey] ?? '') : '';

    if (currentValue !== pending.initialValue) {
      const cleanColLabel = pending.columnLabel.replace(/\s*\(.*?\)\s*/g, '').trim();
      const preview =
        currentValue.length > 28 ? `${currentValue.slice(0, 28)}…` : currentValue || '(cleared)';
      onCommitCellEdit(pending.beforeRows, {
        label: `Edit ${pending.sequenceLabel} · ${cleanColLabel}`,
        detail: preview,
      });
    }
  };

  // Flush any in-progress inline cell edit if the user navigates away from the grid
  useEffect(() => {
    return () => {
      commitPendingCellIfDirty();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCellFocus = (row: SequenceRow, columnKey: keyof SequenceRow, columnLabel: string) => {
    // Commit any previous cell before starting a new one
    if (
      pendingCellEditRef.current &&
      (pendingCellEditRef.current.rowId !== row.id || pendingCellEditRef.current.columnKey !== columnKey)
    ) {
      commitPendingCellIfDirty();
    }

    if (!pendingCellEditRef.current) {
      pendingCellEditRef.current = {
        rowId: row.id,
        sequenceLabel: row.sequence || `Seq ${row.id}`,
        columnKey,
        columnLabel,
        initialValue: String(row[columnKey] ?? ''),
        beforeRows: latestRowsRef.current.map((r) => ({ ...r })),
      };
    }
  };

  // Live cell edit handler (updates by stable row.id)
  const handleCellChange = (rowId: number, columnKey: keyof SequenceRow, value: string) => {
    onLiveRowUpdate((prev) =>
      prev.map((r) => (r.id === rowId ? { ...r, [columnKey]: value } : r))
    );
  };

  const filteredRows = useMemo(() => {
    return rows.filter((row) => {
      if (showOnlyDeWarnings && row.deLine.length <= 72) {
        return false;
      }

      if (filterType !== 'all') {
        if (row.sequenceType !== filterType && row.moleculeType !== filterType) {
          return false;
        }
      }

      if (searchTerm.trim()) {
        const search = searchTerm.toLowerCase();
        const matchesAny = CLARIVATE_COLUMNS.some((col) => {
          const val = String(row[col.key] ?? '').toLowerCase();
          return val.includes(search);
        });
        if (!matchesAny) return false;
      }

      return true;
    });
  }, [rows, searchTerm, filterType, showOnlyDeWarnings]);

  const deWarningsCount = useMemo(() => {
    return rows.filter((r) => r.deLine && r.deLine.length > 72).length;
  }, [rows]);

  const p1Count = useMemo(() => rows.filter((r) => r.sequenceType === 'P1').length, [rows]);
  const dnaCount = useMemo(() => rows.filter((r) => r.sequenceType === 'N(DNA)').length, [rows]);
  const rnaCount = useMemo(() => rows.filter((r) => r.sequenceType === 'N(RNA)').length, [rows]);

  return (
    <div className="max-w-[1440px] mx-auto space-y-4">
      {/* Clean Single-Row Responsive Toolbar */}
      <div className="bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-lg px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Search & Filters */}
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-0">
          <div className="relative flex-1 min-w-[200px] max-w-xs">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter sequences or keywords..."
              className="w-full h-8 pl-8 pr-7 bg-slate-50 dark:bg-[#0d1118] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 transition-colors"
            />
            {searchTerm && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  setSearchTerm('');
                }}
                onClick={() => setSearchTerm('')}
                className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Clear filter"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value={filterType}
            onChange={(e) => setFilterType(e.target.value)}
            aria-label="Filter by sequence type"
            className="h-8 px-2.5 bg-slate-50 dark:bg-[#0d1118] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-800 dark:text-slate-200 text-xs focus:outline-none focus:border-blue-500 cursor-pointer transition-colors"
          >
            <option value="all">All Types</option>
            <option value="P1">Protein (P1)</option>
            <option value="N(DNA)">DNA (N(DNA))</option>
            <option value="N(RNA)">RNA (N(RNA))</option>
          </select>

          {deWarningsCount > 0 && (
            <button
              type="button"
              onClick={() => setShowOnlyDeWarnings((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 h-8 px-2.5 rounded-md text-xs font-medium border transition-colors cursor-pointer whitespace-nowrap ${
                showOnlyDeWarnings
                  ? 'bg-amber-100 border-amber-400 text-amber-950 dark:bg-amber-950/70 dark:border-amber-600 dark:text-amber-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200 hover:border-amber-300 dark:bg-amber-950/30 dark:text-amber-300 dark:border-amber-800/60'
              }`}
            >
              <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
              <span className="tabular-nums">{deWarningsCount} over 72 chars</span>
            </button>
          )}
        </div>

        {/* Unboxed Inline Stats */}
        <div className="hidden xl:flex items-center gap-2.5 text-xs text-slate-500 dark:text-slate-400 font-mono tabular-nums">
          <span>
            Total <strong className="text-slate-900 dark:text-slate-100">{rows.length}</strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">&middot;</span>
          <span>
            P1 <strong className="text-slate-700 dark:text-slate-300">{p1Count}</strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">&middot;</span>
          <span>
            DNA <strong className="text-slate-700 dark:text-slate-300">{dnaCount}</strong>
          </span>
          <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">&middot;</span>
          <span>
            RNA <strong className="text-slate-700 dark:text-slate-300">{rnaCount}</strong>
          </span>
        </div>

        {/* Action Buttons */}
        <div className="flex items-center gap-2 shrink-0 justify-end">
          <button
            type="button"
            onClick={onAddRow}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-white hover:bg-slate-50 dark:bg-[#161c28] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium border border-slate-200 dark:border-slate-700/80 transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Row</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (rows.length === 0) return;
              if (isConfirmingClear) {
                onClearGrid();
                setIsConfirmingClear(false);
              } else {
                setIsConfirmingClear(true);
                setTimeout(() => setIsConfirmingClear(false), 4000);
              }
            }}
            disabled={rows.length === 0}
            className={`inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium border transition-colors whitespace-nowrap ${
              rows.length === 0
                ? 'opacity-40 cursor-not-allowed bg-slate-50 dark:bg-[#0d1118] text-slate-400 border-slate-200 dark:border-slate-800'
                : isConfirmingClear
                ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-700 cursor-pointer'
                : 'bg-white hover:bg-rose-50 dark:bg-[#161c28] dark:hover:bg-rose-950/40 text-slate-700 hover:text-rose-600 dark:text-slate-200 dark:hover:text-rose-300 border-slate-200 dark:border-slate-700/80 hover:border-rose-200 dark:hover:border-rose-900/60 cursor-pointer'
            }`}
            title={isConfirmingClear ? 'Click again to clear all rows' : 'Clear all rows from grid'}
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{isConfirmingClear ? 'Confirm Clear' : 'Clear'}</span>
          </button>

          <button
            type="button"
            onClick={onExportCSV}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* High-Density 20-Column Data Grid */}
      <div className="bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-lg overflow-hidden flex flex-col">
        <div className="overflow-x-auto max-h-[72vh] overflow-y-auto relative">
          <table className="w-full border-collapse text-xs text-left">
            <thead className="sticky top-0 z-20 bg-slate-50 dark:bg-[#0d1118] border-b border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400 text-xs font-medium">
              <tr>
                <th className="sticky left-0 z-30 bg-slate-50 dark:bg-[#0d1118] px-2.5 py-2.5 border-r border-slate-200 dark:border-slate-800 text-center w-10 font-mono text-[11px]">
                  #
                </th>
                {CLARIVATE_COLUMNS.map((col, idx) => (
                  <th
                    key={col.key}
                    className={`px-2.5 py-2.5 border-r border-slate-200 dark:border-slate-800/80 whitespace-nowrap font-medium ${
                      col.width ?? 'min-w-[150px]'
                    } ${
                      idx === 0
                        ? 'sticky left-10 z-30 bg-slate-50 dark:bg-[#0d1118] font-semibold text-slate-900 dark:text-slate-200'
                        : ''
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span>{col.label}</span>
                      {col.key === 'deLine' && (
                        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                          (&le;72)
                        </span>
                      )}
                    </div>
                  </th>
                ))}
              </tr>
            </thead>

            <tbody className="divide-y divide-slate-100 dark:divide-slate-800/70 font-mono">
              {rows.length === 0 ? (
                <tr>
                  <td
                    colSpan={CLARIVATE_COLUMNS.length + 1}
                    className="py-16 px-4 text-center text-slate-500 font-sans"
                  >
                    <FileSpreadsheet className="w-8 h-8 mx-auto mb-3 text-slate-400 dark:text-slate-600" />
                    <p className="font-semibold text-slate-800 dark:text-slate-200 text-sm">
                      Master Grid is empty
                    </p>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-sm mx-auto">
                      Initialize a fresh batch of sequences or add individual rows to begin editing.
                    </p>
                    <div className="flex items-center justify-center gap-2 mt-4">
                      <button
                        type="button"
                        onClick={() => onQuickInitRows(10)}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-xs font-medium cursor-pointer transition-colors"
                      >
                        <RefreshCw className="w-3.5 h-3.5" />
                        <span>Initialize 10 Sequences</span>
                      </button>
                      <button
                        type="button"
                        onClick={onAddRow}
                        className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-white dark:bg-[#161c28] hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium border border-slate-200 dark:border-slate-700/80 cursor-pointer transition-colors"
                      >
                        <Plus className="w-3.5 h-3.5" />
                        <span>Add Row</span>
                      </button>
                    </div>
                  </td>
                </tr>
              ) : filteredRows.length === 0 ? (
                <tr>
                  <td
                    colSpan={CLARIVATE_COLUMNS.length + 1}
                    className="py-14 px-4 text-center text-slate-500 font-sans"
                  >
                    <p className="font-medium text-slate-700 dark:text-slate-300 text-xs">
                      No sequences match your current filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setSearchTerm('');
                        setFilterType('all');
                        setShowOnlyDeWarnings(false);
                      }}
                      className="mt-3 inline-flex items-center px-3 h-8 rounded-md bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-medium cursor-pointer transition-colors"
                    >
                      Reset Filters
                    </button>
                  </td>
                </tr>
              ) : (
                filteredRows.map((row, rIdx) => {
                  const deLength = row.deLine?.length || 0;
                  const isDeOver = deLength > 72;
                  const rowBgClass = isDeOver
                    ? 'bg-amber-50/60 dark:bg-amber-950/20'
                    : rIdx % 2 === 0
                    ? 'bg-white dark:bg-[#111620]'
                    : 'bg-slate-50/50 dark:bg-[#0e131c]';
                  const stickyCellBg = isDeOver
                    ? 'bg-amber-50 dark:bg-[#1c1811]'
                    : rIdx % 2 === 0
                    ? 'bg-white dark:bg-[#111620]'
                    : 'bg-slate-50 dark:bg-[#0e131c]';

                  return (
                    <tr
                      key={row.id}
                      className={`${rowBgClass} hover:bg-slate-100/70 dark:hover:bg-slate-800/40 transition-colors`}
                    >
                      <td
                        className={`sticky left-0 z-10 px-2 py-1.5 border-r border-slate-200 dark:border-slate-800/80 text-center text-[11px] text-slate-400 dark:text-slate-500 tabular-nums ${stickyCellBg}`}
                      >
                        {rIdx + 1}
                      </td>

                      {CLARIVATE_COLUMNS.map((col, cIdx) => {
                        const cellVal = String(row[col.key] ?? '');
                        const isFirstCol = cIdx === 0;
                        const isDeCol = col.key === 'deLine';

                        return (
                          <td
                            key={col.key}
                            className={`p-0 border-r border-slate-200/80 dark:border-slate-800/60 align-middle ${
                              isFirstCol ? `sticky left-10 z-10 ${stickyCellBg}` : ''
                            }`}
                          >
                            <div className="relative">
                              <input
                                type="text"
                                value={cellVal}
                                onFocus={() => handleCellFocus(row, col.key, col.label)}
                                onChange={(e) => handleCellChange(row.id, col.key, e.target.value)}
                                onBlur={commitPendingCellIfDirty}
                                className={`w-full h-9 px-2.5 bg-transparent focus:bg-white dark:focus:bg-[#161c28] focus:outline-none focus:ring-1 focus:ring-inset focus:ring-blue-500 text-xs transition-colors ${
                                  isFirstCol
                                    ? 'font-semibold text-slate-900 dark:text-slate-100'
                                    : isDeCol && isDeOver
                                    ? 'text-amber-700 dark:text-amber-400 font-medium pr-9'
                                    : isDeCol
                                    ? 'text-slate-800 dark:text-slate-200 pr-9'
                                    : 'text-slate-700 dark:text-slate-300'
                                }`}
                              />

                              {isDeCol && cellVal.length > 0 && (
                                <span
                                  className={`absolute right-2 top-1/2 -translate-y-1/2 text-[10px] tabular-nums font-mono pointer-events-none ${
                                    isDeOver
                                      ? 'text-amber-600 dark:text-amber-400 font-semibold'
                                      : 'text-slate-400 dark:text-slate-500'
                                  }`}
                                >
                                  {cellVal.length}
                                </span>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Clean Table Footer */}
        <div className="px-4 py-2.5 bg-slate-50 dark:bg-[#0d1118] border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-sans">
          <span>
            Showing{' '}
            <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums font-medium">
              {filteredRows.length}
            </strong>{' '}
            of{' '}
            <strong className="text-slate-800 dark:text-slate-200 font-mono tabular-nums font-medium">
              {rows.length}
            </strong>{' '}
            sequences
          </span>
          <button
            type="button"
            onClick={onGoToBulkEditor}
            className="text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 font-medium inline-flex items-center gap-1 cursor-pointer"
          >
            <span>Edit in Bulk Editor</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </div>
  );
};
