import React, { useState, useMemo } from 'react';
import {
  Upload,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  Search,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  X,
} from 'lucide-react';
import { parseThesaurusExcel } from '../utils/thesaurusParser';
import { TermEntry } from '../types';
import { createDefaultTermMap } from '../data/defaultThesaurus';

interface SetupTabProps {
  termMap: Map<string, TermEntry>;
  setTermMap: React.Dispatch<React.SetStateAction<Map<string, TermEntry>>>;
  numSequences: number;
  setNumSequences: (num: number) => void;
  onInitializeGrid: (num: number) => void;
  onImportCSV: (file: File) => void;
  onContinueToEditor: () => void;
  totalSequences?: number;
  onGoToGrid?: () => void;
}

export const SetupTab: React.FC<SetupTabProps> = ({
  termMap,
  setTermMap,
  numSequences,
  setNumSequences,
  onInitializeGrid,
  onImportCSV,
  onContinueToEditor,
  totalSequences = 0,
  onGoToGrid,
}) => {
  const [loadingThesaurus, setLoadingThesaurus] = useState(false);
  const [thesaurusFileName, setThesaurusFileName] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showTermBrowser, setShowTermBrowser] = useState(false);
  const [termSearch, setTermSearch] = useState('');
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<
    'All' | 'Disease' | 'Tech' | 'SS' | 'Gene' | 'Protein' | 'Uncategorised'
  >('All');

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const csvInputRef = React.useRef<HTMLInputElement>(null);

  const filteredTermsList = useMemo(() => {
    const list: [string, TermEntry][] = [];
    const searchLower = termSearch.trim().toLowerCase();
    for (const [key, entry] of termMap.entries()) {
      if (selectedCategoryFilter !== 'All' && !entry.categories.has(selectedCategoryFilter)) {
        continue;
      }
      if (searchLower) {
        const matchesOriginal = entry.original.toLowerCase().includes(searchLower);
        const matchesPref = entry.preferred?.toLowerCase().includes(searchLower);
        const matchesAct = entry.activity?.toLowerCase().includes(searchLower);
        if (!matchesOriginal && !matchesPref && !matchesAct) continue;
      }
      list.push([key, entry]);
    }
    return list.sort((a, b) => a[1].original.localeCompare(b[1].original));
  }, [termMap, termSearch, selectedCategoryFilter]);

  const thesaurusCounts = useMemo(() => {
    let diseaseCount = 0;
    let techCount = 0;
    let ssCount = 0;
    let geneCount = 0;
    let proteinCount = 0;
    let uncatCount = 0;
    let preferredMappingCount = 0;
    let useAlsoMappingCount = 0;
    let activityMappingCount = 0;

    for (const entry of termMap.values()) {
      if (entry.categories.has('Disease')) diseaseCount++;
      if (entry.categories.has('Tech')) techCount++;
      if (entry.categories.has('SS')) ssCount++;
      if (entry.categories.has('Gene')) geneCount++;
      if (entry.categories.has('Protein')) proteinCount++;
      if (entry.categories.has('Uncategorised')) uncatCount++;
      if (entry.preferred && entry.preferred.trim().length > 0) preferredMappingCount++;
      if (entry.useAlso && entry.useAlso.length > 0) useAlsoMappingCount += entry.useAlso.length;
      if (entry.activity && entry.activity.trim().length > 0) activityMappingCount++;
    }

    return {
      totalLoaded: termMap.size,
      diseaseCount,
      techCount,
      ssCount,
      geneCount,
      proteinCount,
      uncatCount,
      preferredMappingCount,
      useAlsoMappingCount,
      activityMappingCount,
    };
  }, [termMap]);

  const handleThesaurusUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      setLoadingThesaurus(true);
      setUploadError(null);
      try {
        const result = await parseThesaurusExcel(file, termMap);
        setTermMap(result.termMap);
        setThesaurusFileName(file.name);
      } catch (err) {
        console.error('Failed to parse thesaurus:', err);
        setUploadError('Could not read the workbook. Please upload a valid .xlsx, .xlsm, or .xls thesaurus file.');
      } finally {
        setLoadingThesaurus(false);
        e.target.value = '';
      }
    }
  };

  const handleResetThesaurus = () => {
    setTermMap(createDefaultTermMap());
    setThesaurusFileName(null);
    setUploadError(null);
  };

  const domainRows = [
    { label: 'Disease', detail: 'Col 7 · /activity qualifier', count: thesaurusCounts.diseaseCount },
    { label: 'Technology Focus', detail: 'Col 9 · Biotech methods', count: thesaurusCounts.techCount },
    { label: 'Sequence Specific', detail: 'Col 8 · CRISPR, CDRs, cDNA', count: thesaurusCounts.ssCount },
    { label: 'Gene Symbols', detail: 'Col 8 · Gene identifiers', count: thesaurusCounts.geneCount },
    { label: 'Protein Targets', detail: 'Col 8 · Receptors & targets', count: thesaurusCounts.proteinCount },
    { label: 'Descriptors', detail: 'Col 9 · General qualifiers', count: thesaurusCounts.uncatCount },
  ];

  return (
    <div className="max-w-[1200px] mx-auto space-y-6">
      {/* Clean Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 pb-1">
        <div>
          <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
            Workspace Setup
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Load a Clarivate thesaurus workbook or configure the sequence batch size before indexing.
          </p>
        </div>
        <button
          type="button"
          onClick={onContinueToEditor}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors self-start sm:self-auto cursor-pointer"
        >
          <span>Continue to Bulk Editor</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left: Controlled Thesaurus */}
        <section className="lg:col-span-7 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-lg divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {/* Header & Upload */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                  Controlled Thesaurus Dictionary
                </h2>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                  Synchronize controlled terms and disease activities from an official Clarivate Excel workbook.
                </p>
              </div>
              {thesaurusFileName && (
                <button
                  type="button"
                  onClick={handleResetThesaurus}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white rounded-md border border-slate-200 dark:border-slate-700/80 hover:bg-slate-50 dark:hover:bg-slate-800/70 transition-colors shrink-0 cursor-pointer"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.xlsm"
              onChange={handleThesaurusUpload}
              className="hidden"
            />

            {uploadError && (
              <div className="flex items-start gap-2.5 p-3 rounded-md bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <span className="flex-1">{uploadError}</span>
                <button
                  type="button"
                  onClick={() => setUploadError(null)}
                  className="text-amber-600 dark:text-amber-400 hover:opacity-75 cursor-pointer"
                  aria-label="Dismiss error"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {thesaurusFileName ? (
              <div className="flex items-center justify-between gap-3 py-2.5 px-3.5 rounded-md bg-slate-50 dark:bg-[#161c28] border border-slate-200/90 dark:border-slate-800">
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-900 dark:text-slate-100 truncate">
                      {thesaurusFileName}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                      {thesaurusCounts.totalLoaded.toLocaleString()} terms loaded
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={loadingThesaurus}
                  className="px-2.5 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white bg-white dark:bg-slate-800 hover:bg-slate-100 dark:hover:bg-slate-700 border border-slate-200 dark:border-slate-700 rounded-md shrink-0 transition-colors cursor-pointer"
                >
                  {loadingThesaurus ? 'Parsing...' : 'Replace'}
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={loadingThesaurus}
                className="w-full py-3.5 px-4 rounded-md border border-dashed border-slate-300 dark:border-slate-700 hover:border-blue-500 dark:hover:border-blue-400 bg-slate-50/60 hover:bg-slate-50 dark:bg-[#151a25]/60 dark:hover:bg-[#151a25] transition-colors flex items-center gap-3 cursor-pointer text-left"
              >
                <Upload className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
                <div className="min-w-0">
                  <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                    {loadingThesaurus ? 'Parsing workbook sheets...' : 'Upload Clarivate Thesaurus Workbook (.xlsx / .xlsm)'}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Built-in core vocabulary active ({thesaurusCounts.totalLoaded.toLocaleString()} terms). Custom terms auto-prefix with <code className="font-mono">@</code>.
                  </div>
                </div>
              </button>
            )}
          </div>

          {/* Vocabulary Breakdown (Clean Hairline List — No Boxed Stat Tiles) */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Loaded Vocabulary Breakdown
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500 dark:text-slate-400">
                {thesaurusCounts.totalLoaded.toLocaleString()} total
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 divide-y divide-slate-100 dark:divide-slate-800/70">
              {domainRows.map((row) => (
                <div
                  key={row.label}
                  className="py-2.5 flex items-baseline justify-between gap-3 sm:border-b sm:border-slate-100 sm:dark:border-slate-800/70 sm:last:border-b-0 sm:[&:nth-last-child(2)]:border-b-0"
                >
                  <div className="min-w-0">
                    <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                      {row.label}
                    </div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400">
                      {row.detail}
                    </div>
                  </div>
                  <span className="text-xs font-mono font-semibold tabular-nums text-slate-900 dark:text-slate-100 shrink-0">
                    {row.count.toLocaleString()}
                  </span>
                </div>
              ))}
            </div>

            {/* Mappings Meta & Inspector Toggle */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70 flex flex-wrap items-center justify-between gap-3 text-[11px] text-slate-500 dark:text-slate-400">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                <span>
                  Preferred: <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{thesaurusCounts.preferredMappingCount.toLocaleString()}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">&middot;</span>
                <span>
                  USE ALSO: <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{thesaurusCounts.useAlsoMappingCount.toLocaleString()}</strong>
                </span>
                <span className="text-slate-300 dark:text-slate-700">&middot;</span>
                <span>
                  Activities: <strong className="font-mono tabular-nums text-slate-700 dark:text-slate-300">{thesaurusCounts.activityMappingCount.toLocaleString()}</strong>
                </span>
              </div>

              <button
                type="button"
                onClick={() => setShowTermBrowser(!showTermBrowser)}
                className="inline-flex items-center gap-1 text-xs font-medium text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 transition-colors cursor-pointer"
              >
                <Search className="w-3 h-3" />
                <span>{showTermBrowser ? 'Hide Lookup' : 'Inspect Terms'}</span>
                {showTermBrowser ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>
            </div>

            {/* Collapsible Term Browser */}
            {showTermBrowser && (
              <div className="pt-3 space-y-3 border-t border-slate-100 dark:border-slate-800/70">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search controlled terms (e.g. cancer, CRISPR, FASL, PCR)..."
                    value={termSearch}
                    onChange={(e) => setTermSearch(e.target.value)}
                    className="w-full h-9 bg-slate-50 dark:bg-[#0d1118] border border-slate-200 dark:border-slate-700/80 rounded-md pl-8.5 pr-3 text-xs text-slate-900 dark:text-slate-100 placeholder-slate-400 focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 transition-colors"
                  />
                </div>

                <div className="flex flex-wrap gap-1">
                  {(['All', 'Disease', 'Tech', 'SS', 'Gene', 'Protein', 'Uncategorised'] as const).map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategoryFilter(cat)}
                      className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer ${
                        selectedCategoryFilter === cat
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800/80 hover:text-slate-900 dark:hover:text-slate-200'
                      }`}
                    >
                      {cat === 'Tech'
                        ? 'Tech (Col 9)'
                        : cat === 'Uncategorised'
                        ? 'Descriptors (Col 9)'
                        : cat === 'Disease'
                        ? 'Disease (Col 7)'
                        : cat === 'All'
                        ? 'All'
                        : `${cat} (Col 8)`}
                    </button>
                  ))}
                </div>

                <div className="max-h-56 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-md bg-slate-50/50 dark:bg-[#0d1118] divide-y divide-slate-100 dark:divide-slate-800/70 text-xs">
                  {filteredTermsList.slice(0, 100).map(([lower, entry]) => (
                    <div
                      key={lower}
                      className="px-3 py-2 flex items-center justify-between gap-3 hover:bg-slate-100/70 dark:hover:bg-slate-800/40"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-medium text-slate-900 dark:text-slate-100">{entry.original}</span>
                          {entry.activity && (
                            <span className="font-mono text-[11px] text-emerald-700 dark:text-emerald-400">
                              /{entry.activity}
                            </span>
                          )}
                          {entry.preferred && entry.preferred.toLowerCase() !== entry.original.toLowerCase() && (
                            <span className="text-[11px] text-blue-600 dark:text-blue-400">
                              &rarr; {entry.preferred}
                            </span>
                          )}
                        </div>
                        {entry.useAlso && entry.useAlso.length > 0 && (
                          <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                            Use also: {entry.useAlso.join(', ')}
                          </div>
                        )}
                      </div>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400 font-mono shrink-0">
                        {Array.from(entry.categories)
                          .map((c) => (c === 'Uncategorised' ? 'Descriptor' : c))
                          .join(', ')}
                      </span>
                    </div>
                  ))}
                  {filteredTermsList.length === 0 && (
                    <div className="p-4 text-center text-xs text-slate-500">
                      No terms found for &ldquo;{termSearch}&rdquo;.
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Right: Sequence Batch Initialization */}
        <section className="lg:col-span-5 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-lg divide-y divide-slate-200/80 dark:divide-slate-800/80">
          <div className="p-5 sm:p-6 space-y-4">
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Initialize Master Grid
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Generate a blank 20-column Clarivate template numbered Seq 1 through Seq N.
              </p>
            </div>

            <div className="space-y-2.5">
              <label
                htmlFor="setup-seq-count"
                className="block text-xs font-medium text-slate-700 dark:text-slate-300"
              >
                Sequence Count
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="setup-seq-count"
                  type="number"
                  min={1}
                  max={5000}
                  value={numSequences}
                  onChange={(e) => setNumSequences(Math.max(1, parseInt(e.target.value) || 1))}
                  className="flex-1 h-9 px-3 bg-slate-50 dark:bg-[#0d1118] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 font-mono text-xs tabular-nums focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 transition-colors"
                />
                <button
                  type="button"
                  onClick={() => onInitializeGrid(numSequences)}
                  className="h-9 px-4 bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Generate Grid
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                <span className="text-[11px] text-slate-500 dark:text-slate-400 mr-1">Presets:</span>
                {[10, 25, 50, 100, 250].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setNumSequences(preset);
                      onInitializeGrid(preset);
                    }}
                    className="px-2 py-1 text-[11px] font-mono tabular-nums text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white bg-slate-100 hover:bg-slate-200/80 dark:bg-slate-800/80 dark:hover:bg-slate-700/80 rounded-md transition-colors cursor-pointer"
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Import Existing CSV */}
          <div className="p-5 sm:p-6">
            <input
              ref={csvInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files[0]) {
                  onImportCSV(e.target.files[0]);
                  e.target.value = '';
                }
              }}
            />
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs font-medium text-slate-800 dark:text-slate-200">
                  Import Existing Sequence CSV
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Load a previously exported 20-column Clarivate file.
                </div>
              </div>
              <button
                type="button"
                onClick={() => csvInputRef.current?.click()}
                className="h-8 px-3 rounded-md border border-slate-200 dark:border-slate-700/80 bg-white dark:bg-[#161c28] hover:bg-slate-50 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Import CSV
              </button>
            </div>
          </div>

          {/* Active Workspace Summary */}
          <div className="p-5 sm:p-6 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Active Master Grid
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-600 dark:text-slate-300">
                {totalSequences > 0 ? `${totalSequences.toLocaleString()} rows (Seq 1–${totalSequences})` : 'Empty'}
              </span>
            </div>

            {totalSequences > 0 ? (
              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={onContinueToEditor}
                  className="flex-1 h-9 px-3.5 bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900 rounded-md text-xs font-medium transition-colors inline-flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span>Open Bulk Editor</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
                {onGoToGrid && (
                  <button
                    type="button"
                    onClick={onGoToGrid}
                    className="h-9 px-3.5 bg-white dark:bg-[#161c28] hover:bg-slate-50 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 text-slate-700 dark:text-slate-200 rounded-md text-xs font-medium transition-colors cursor-pointer"
                  >
                    View Grid
                  </button>
                )}
              </div>
            ) : (
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Generate rows above or import a CSV to begin indexing.
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
