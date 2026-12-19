import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  RotateCcw,
  Check,
  AlertTriangle,
  ExternalLink,
  Plus,
  X,
  Search,
} from 'lucide-react';
import { BulkEditState, TermEntry } from '../types';
import { parseSequenceIds } from '../utils/sequenceProcessor';
import { normalizeTechSskwTerm } from '../data/defaultThesaurus';

interface BulkEditorTabProps {
  bulkState: BulkEditState;
  setBulkState: React.Dispatch<React.SetStateAction<BulkEditState>>;
  termMap: Map<string, TermEntry>;
  dropdownChoices: {
    Disease: string[];
    Tech: string[];
    SS: string[];
    Gene: string[];
    Protein: string[];
    Uncategorised: string[];
  };
  totalSequences: number;
  onApplyEdits: () => void;
  onClearEditor: () => void;
  onGoToGrid: () => void;
}

type KeywordFieldKey =
  | 'diseaseKeywords'
  | 'techKeywords'
  | 'ssKeywords'
  | 'geneKeywords'
  | 'proteinKeywords'
  | 'uncatKeywords';

interface KeywordFieldInputProps {
  label: string;
  field: KeywordFieldKey;
  categoryLabel: string;
  choices: string[];
  selectedKeywords: string[];
  onAddKeyword: (kw: string, field: KeywordFieldKey) => void;
  onRemoveKeyword: (kw: string, field: KeywordFieldKey) => void;
  termMap: Map<string, TermEntry>;
  placeholder: string;
  chipTone: 'slate' | 'blue' | 'emerald' | 'amber' | 'violet';
}

const CHIP_TONES: Record<KeywordFieldInputProps['chipTone'], string> = {
  slate:
    'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800/80 dark:text-slate-200 dark:border-slate-700/80',
  blue:
    'bg-blue-50/80 text-blue-800 border-blue-200/80 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800/60',
  emerald:
    'bg-emerald-50/80 text-emerald-800 border-emerald-200/80 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800/60',
  amber:
    'bg-amber-50/80 text-amber-900 border-amber-200/80 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800/60',
  violet:
    'bg-violet-50/80 text-violet-800 border-violet-200/80 dark:bg-violet-950/50 dark:text-violet-300 dark:border-violet-800/60',
};

const KeywordFieldInput: React.FC<KeywordFieldInputProps> = ({
  label,
  field,
  categoryLabel,
  choices,
  selectedKeywords,
  onAddKeyword,
  onRemoveKeyword,
  termMap,
  placeholder,
  chipTone,
}) => {
  const [search, setSearch] = useState('');
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredSuggestions = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return choices.slice(0, 15);
    return choices.filter((item) => item.toLowerCase().includes(q)).slice(0, 25);
  }, [search, choices]);

  return (
    <div className="space-y-2" ref={containerRef}>
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <label className="text-xs font-medium text-slate-700 dark:text-slate-300">
            {label}
          </label>
          {selectedKeywords.length > 0 && (
            <button
              type="button"
              onClick={() => {
                for (const kw of [...selectedKeywords]) {
                  onRemoveKeyword(kw, field);
                }
              }}
              className="text-[11px] text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
              title={`Clear all ${label.toLowerCase()}`}
            >
              Clear
            </button>
          )}
        </div>
        <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
          {categoryLabel}
        </span>
      </div>

      <div className="relative">
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative flex-1">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setIsOpen(true);
              }}
              onFocus={() => setIsOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  if (search.trim()) {
                    onAddKeyword(search.trim(), field);
                    setSearch('');
                    setIsOpen(false);
                  }
                } else if (e.key === 'Escape') {
                  setIsOpen(false);
                }
              }}
              placeholder={placeholder}
              className="w-full h-9 pl-8.5 pr-8 bg-slate-50 hover:bg-white dark:bg-[#0d1118] dark:hover:bg-[#141a26] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors"
            />
            {search && (
              <button
                type="button"
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  setSearch('');
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  setSearch('');
                }}
                className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                aria-label="Clear search"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <select
            value=""
            onChange={(e) => {
              if (e.target.value) onAddKeyword(e.target.value, field);
            }}
            aria-label={`Browse ${label}`}
            className="w-full sm:w-32 h-9 px-2.5 bg-white hover:bg-slate-50 dark:bg-[#161c28] dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-700 dark:text-slate-200 text-xs focus:outline-none focus:border-blue-500 cursor-pointer shrink-0 transition-colors"
          >
            <option value="">Browse...</option>
            {choices.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        {isOpen && (
          <div className="absolute z-30 left-0 right-0 mt-1.5 max-h-56 overflow-y-auto bg-white dark:bg-[#141923] border border-slate-200 dark:border-slate-700/90 rounded-lg shadow-lg py-1 text-xs divide-y divide-slate-100 dark:divide-slate-800/80">
            <div className="px-3 py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-[#0e131c] flex items-center justify-between">
              <span>{categoryLabel} terms ({filteredSuggestions.length})</span>
              <span className="font-mono text-[10px]">Enter to add</span>
            </div>

            {filteredSuggestions.map((item) => {
              const entry = termMap.get(item.toLowerCase());
              return (
                <button
                  key={item}
                  type="button"
                  onClick={() => {
                    onAddKeyword(item, field);
                    setSearch('');
                    setIsOpen(false);
                  }}
                  className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 group transition-colors cursor-pointer"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-slate-900 dark:text-slate-100 truncate">{item}</span>
                      {entry?.preferred && entry.preferred.toLowerCase() !== item.toLowerCase() && (
                        <span className="text-[11px] text-blue-600 dark:text-blue-400 font-mono truncate">
                          &rarr; {entry.preferred}
                        </span>
                      )}
                    </div>
                    {entry?.useAlso && entry.useAlso.length > 0 && (
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 font-mono truncate">
                        + {entry.useAlso.join(', ')}
                      </div>
                    )}
                  </div>
                  <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0" />
                </button>
              );
            })}

            {search.trim() && (
              <button
                type="button"
                onClick={() => {
                  onAddKeyword(search.trim(), field);
                  setSearch('');
                  setIsOpen(false);
                }}
                className="w-full text-left px-3 py-2 bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 text-amber-900 dark:text-amber-300 flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="inline-flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                  <span>
                    Add custom term <strong className="font-mono">@{search.trim().replace(/^@+/, '')}</strong>
                  </span>
                </span>
                <span className="text-[11px] text-amber-700 dark:text-amber-400">Custom</span>
              </button>
            )}
          </div>
        )}
      </div>

      {selectedKeywords.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-0.5">
          {selectedKeywords.map((kw) => (
            <span
              key={kw}
              className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono border ${CHIP_TONES[chipTone]}`}
            >
              <span>{kw}</span>
              <button
                type="button"
                onClick={() => onRemoveKeyword(kw, field)}
                className="opacity-65 hover:opacity-100 cursor-pointer"
                aria-label={`Remove ${kw}`}
              >
                <X className="w-3 h-3" />
              </button>
            </span>
          ))}
        </div>
      )}
    </div>
  );
};

export const BulkEditorTab: React.FC<BulkEditorTabProps> = ({
  bulkState,
  setBulkState,
  termMap,
  dropdownChoices,
  totalSequences,
  onApplyEdits,
  onClearEditor,
}) => {
  const [diseaseSearch, setDiseaseSearch] = useState('');
  const [isDiseaseOpen, setIsDiseaseOpen] = useState(false);
  const diseaseContainerRef = useRef<HTMLDivElement>(null);

  const [activeTechTab, setActiveTechTab] = useState<'tech' | 'uncat' | 'all'>('tech');
  const [activeSsTab, setActiveSsTab] = useState<'ss' | 'gene' | 'protein' | 'all'>('ss');
  const [ssKwWarning, setSsKwWarning] = useState<string | null>(null);

  const handleResetForm = () => {
    setDiseaseSearch('');
    setIsDiseaseOpen(false);
    setSsKwWarning(null);
    onClearEditor();
  };

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (diseaseContainerRef.current && !diseaseContainerRef.current.contains(event.target as Node)) {
        setIsDiseaseOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredDiseaseSuggestions = useMemo(() => {
    const query = diseaseSearch.trim().toLowerCase();
    if (!query) {
      return dropdownChoices.Disease.slice(0, 15).map((item) => {
        const lower = item.split('/')[0].trim().toLowerCase();
        const entry = termMap.get(lower);
        return {
          original: entry?.original || item.split('/')[0].trim(),
          activity: entry?.activity || (item.includes('/') ? item.split('/')[1].trim() : ''),
        };
      });
    }

    const matches: { original: string; activity: string }[] = [];
    const seen = new Set<string>();

    for (const [, entry] of termMap.entries()) {
      if (entry.categories.has('Disease')) {
        const matchTerm = entry.original.toLowerCase().includes(query);
        const matchPref = entry.preferred && entry.preferred.toLowerCase().includes(query);
        const matchAct = entry.activity && entry.activity.toLowerCase().includes(query);

        if (matchTerm || matchPref || matchAct) {
          const displayTerm = entry.preferred || entry.original;
          if (!seen.has(displayTerm.toLowerCase())) {
            seen.add(displayTerm.toLowerCase());
            matches.push({
              original: displayTerm,
              activity: entry.activity || '',
            });
          }
        }
      }
    }

    for (const item of dropdownChoices.Disease) {
      if (item.toLowerCase().includes(query)) {
        const baseName = item.split('/')[0].trim();
        if (!seen.has(baseName.toLowerCase())) {
          seen.add(baseName.toLowerCase());
          const entry = termMap.get(baseName.toLowerCase());
          matches.push({
            original: baseName,
            activity: entry?.activity || (item.includes('/') ? item.split('/')[1].trim() : ''),
          });
        }
      }
    }

    return matches.slice(0, 25);
  }, [diseaseSearch, dropdownChoices.Disease, termMap]);

  const targetIds = useMemo(() => {
    return parseSequenceIds(bulkState.targetRange, totalSequences);
  }, [bulkState.targetRange, totalSequences]);

  const targetCount = targetIds === 'ALL' ? totalSequences : targetIds.size;

  const deLength = bulkState.deBase.length;
  const isDeOverLimit = deLength > 72;
  const deRemaining = 72 - deLength;

  const totalSsCount =
    bulkState.ssKeywords.length +
    bulkState.geneKeywords.length +
    bulkState.proteinKeywords.length;

  const totalTechCount =
    bulkState.techKeywords.length +
    bulkState.uncatKeywords.length;

  const refLocPreview = useMemo(() => {
    if (bulkState.refLocType === 'Skip') return 'Unchanged';
    if (bulkState.refLocType === 'Claim') {
      const num = bulkState.refLocNum.trim().replace(/^claim\s*/i, '');
      return num ? `Claim ${num}` : 'Claim [Number]';
    }
    if (bulkState.refLocType === 'Example') {
      const num = bulkState.refLocNum.trim().replace(/^example\s*/i, '').replace(/^ex\.?\s*/i, '');
      return num ? `Example ${num}` : 'Example [Number]';
    }
    if (bulkState.refLocType === 'Disclosure Y') return 'Disclosure Y';
    if (bulkState.refLocType === 'Features') {
      const num = bulkState.refLocNum.trim().replace(/^features?\s*/i, '');
      return num ? `Features ${num}` : 'Features [Number]';
    }
    return '';
  }, [bulkState.refLocType, bulkState.refLocNum]);

  const physLocPreview = useMemo(() => {
    if (bulkState.physLocType === 'Skip') return 'Unchanged';
    if (bulkState.physLocType === 'Page') {
      const clean = bulkState.physLocVal.trim().replace(/^page\s*/i, '');
      return clean ? `Page ${clean}` : 'Page [Number]';
    }
    if (bulkState.physLocType === 'Figure') {
      const clean = bulkState.physLocVal.trim().replace(/^figure\s*/i, '').replace(/^fig\.?\s*/i, '');
      return clean ? `Figure ${clean}` : 'Figure [Number]';
    }
    if (bulkState.physLocType === 'Column') {
      const clean = bulkState.physLocVal.trim().replace(/^column\s*/i, '').replace(/^col\.?\s*/i, '');
      return clean ? `Column ${clean}` : 'Column [Number]';
    }
    if (bulkState.physLocType === 'SEQ ID NO') {
      return bulkState.physLocVal.trim()
        ? bulkState.physLocVal.trim().replace(/\{x\}|\{id\}/gi, '1')
        : 'SeqID 1';
    }
    return '';
  }, [bulkState.physLocType, bulkState.physLocVal]);

  const handleAddKeyword = (value: string, field: KeywordFieldKey) => {
    let clean = value.trim();
    if (!clean) return;

    if (field === 'ssKeywords') {
      setSsKwWarning(null);
      const allowedTech = normalizeTechSskwTerm(clean);
      if (allowedTech) {
        if (!clean.startsWith('@')) {
          clean = '@' + clean;
        }
      } else {
        const lower = clean.replace(/^@+/, '').split('/')[0].trim().toLowerCase();
        if (termMap.has(lower)) {
          const cats = termMap.get(lower)!.categories;
          const isTechOnly =
            Array.from(cats).some((c) => c === 'Tech' || c === 'Uncategorised') &&
            !Array.from(cats).some((c) => c === 'SS' || c === 'Gene' || c === 'Protein');
          if (isTechOnly) {
            setSsKwWarning(
              `"${clean}" belongs to Technology Focus (Col 9) and cannot be added to SSKW (Col 8). Only approved antibody/structural terms (@antibody, @heavy chain, etc.) are permitted here.`
            );
            return;
          }
        }
      }
    }

    if (!bulkState[field].includes(clean)) {
      setBulkState((prev) => ({
        ...prev,
        [field]: [...prev[field], clean],
      }));
    }
  };

  const handleRemoveKeyword = (kwToRemove: string, field: KeywordFieldKey) => {
    setBulkState((prev) => ({
      ...prev,
      [field]: prev[field].filter((k) => k !== kwToRemove),
    }));
  };

  // Show compact Col 9 combined summary only when terms exist in the non-visible tab
  const hasHiddenTechTerms =
    (activeTechTab === 'tech' && bulkState.uncatKeywords.length > 0) ||
    (activeTechTab === 'uncat' && bulkState.techKeywords.length > 0);

  // Show compact Col 8 combined summary only when terms exist in a non-visible tab
  const hasHiddenSsTerms =
    (activeSsTab === 'ss' && (bulkState.geneKeywords.length > 0 || bulkState.proteinKeywords.length > 0)) ||
    (activeSsTab === 'gene' && (bulkState.ssKeywords.length > 0 || bulkState.proteinKeywords.length > 0)) ||
    (activeSsTab === 'protein' && (bulkState.ssKeywords.length > 0 || bulkState.geneKeywords.length > 0));

  return (
    <div className="max-w-[1380px] mx-auto space-y-5">
      {/* Compact Target Scope & Action Toolbar */}
      <div className="bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-lg px-4 py-3 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <label
            htmlFor="bulk-target-range"
            className="text-xs font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap"
          >
            Target Sequences
          </label>

          <div className="flex items-center gap-1.5">
            <div className="relative">
              <input
                id="bulk-target-range"
                type="text"
                value={bulkState.targetRange}
                onChange={(e) => setBulkState((prev) => ({ ...prev, targetRange: e.target.value }))}
                placeholder="all or 1-5, 10"
                className="w-32 sm:w-36 h-8 px-2.5 pr-7 bg-slate-50 dark:bg-[#0d1118] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 font-mono text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 transition-colors"
              />
              {bulkState.targetRange && (
                <button
                  type="button"
                  onMouseDown={(e) => {
                    e.preventDefault();
                    setBulkState((prev) => ({ ...prev, targetRange: '' }));
                  }}
                  onClick={() => setBulkState((prev) => ({ ...prev, targetRange: '' }))}
                  className="absolute inset-y-0 right-0 pr-2 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                  aria-label="Clear target range"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="inline-flex items-center rounded-md border border-slate-200 dark:border-slate-700/80 bg-slate-50 dark:bg-[#0d1118] p-0.5">
              {['all', '1-5', '6-10'].map((preset) => {
                const isActive = bulkState.targetRange.trim().toLowerCase() === preset.toLowerCase();
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setBulkState((prev) => ({ ...prev, targetRange: preset }))}
                    className={`px-2 py-1 text-[11px] font-mono rounded-sm whitespace-nowrap transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white font-semibold shadow-2xs'
                        : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-200'
                    }`}
                  >
                    {preset}
                  </button>
                );
              })}
            </div>
          </div>

          <span className="text-xs text-slate-500 dark:text-slate-400 whitespace-nowrap">
            Affects{' '}
            <strong
              className={`font-mono tabular-nums font-semibold ${
                targetCount > 0 ? 'text-slate-900 dark:text-slate-100' : 'text-amber-600 dark:text-amber-400'
              }`}
            >
              {targetCount}
            </strong>{' '}
            of <span className="font-mono tabular-nums">{totalSequences}</span> rows
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0 justify-end">
          <button
            type="button"
            onClick={handleResetForm}
            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={onApplyEdits}
            className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-md bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply to Sequences</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Workspace (Single-Elevation Panels with Hairline Dividers) */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Left Panel: Core Attributes, Location, Organism, DE Line, Comments */}
        <section className="xl:col-span-5 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-lg divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {/* 1. Sequence & Molecule Type */}
          <div className="p-5 space-y-3.5">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Sequence &amp; Molecule Type
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Sequence Type
                </label>
                <select
                  value={bulkState.sequenceType}
                  onChange={(e) => setBulkState((prev) => ({ ...prev, sequenceType: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-slate-50 hover:bg-white dark:bg-[#0d1118] dark:hover:bg-[#141a26] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors cursor-pointer"
                >
                  <option value="">No change</option>
                  <option value="P1">P1 (Protein)</option>
                  <option value="N(DNA)">N(DNA) (Deoxyribonucleic Acid)</option>
                  <option value="N(RNA)">N(RNA) (Ribonucleic Acid)</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-600 dark:text-slate-400">
                  Molecule Type
                </label>
                <select
                  value={bulkState.moleculeType}
                  onChange={(e) => setBulkState((prev) => ({ ...prev, moleculeType: e.target.value }))}
                  className="w-full h-9 px-2.5 bg-slate-50 hover:bg-white dark:bg-[#0d1118] dark:hover:bg-[#141a26] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors cursor-pointer"
                >
                  <option value="">No change</option>
                  <option value="protein">protein</option>
                  <option value="peptide">peptide</option>
                  <option value="DNA">DNA</option>
                  <option value="RNA">RNA</option>
                </select>
              </div>
            </div>
          </div>

          {/* 2. Patent Location Reference (Cols 5 & 6) */}
          <div className="p-5 space-y-4">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Patent Location Reference
              </h2>
              <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                Claim &gt; Example &gt; Disclosure
              </span>
            </div>

            {/* Referred To Location (Col 5) */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-400">
                  Referred To <span className="text-slate-400 dark:text-slate-500 font-normal">(Col 5)</span>
                </span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {refLocPreview}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                {(['Skip', 'Claim', 'Example', 'Disclosure Y', 'Features'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setBulkState((prev) => ({ ...prev, refLocType: mode }))}
                    className={`h-8 px-1.5 rounded-md text-xs font-medium border text-center truncate transition-colors cursor-pointer ${
                      bulkState.refLocType === mode
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900 dark:bg-[#0d1118] dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-800/80 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {(bulkState.refLocType === 'Claim' ||
                bulkState.refLocType === 'Example' ||
                bulkState.refLocType === 'Features') && (
                <div className="flex items-center rounded-md bg-slate-50 dark:bg-[#0d1118] border border-slate-200 dark:border-slate-700/80 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 overflow-hidden transition-colors">
                  <span className="px-3 h-9 inline-flex items-center bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 text-xs font-medium border-r border-slate-200 dark:border-slate-700/80 shrink-0">
                    {bulkState.refLocType}
                  </span>
                  <input
                    type="text"
                    value={bulkState.refLocNum}
                    onChange={(e) => setBulkState((prev) => ({ ...prev, refLocNum: e.target.value }))}
                    placeholder={
                      bulkState.refLocType === 'Claim'
                        ? 'e.g. 1 or 1-5'
                        : bulkState.refLocType === 'Example'
                        ? 'e.g. 2 or 2A'
                        : 'e.g. 1 or Table 3'
                    }
                    className="w-full h-9 px-3 bg-transparent text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none"
                  />
                </div>
              )}
            </div>

            {/* Physical Location (Col 6) */}
            <div className="space-y-2 pt-1">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-slate-600 dark:text-slate-400">
                  Physical Location <span className="text-slate-400 dark:text-slate-500 font-normal">(Col 6)</span>
                </span>
                <span className="font-mono text-[11px] text-slate-700 dark:text-slate-300">
                  {physLocPreview}
                </span>
              </div>

              <div className="grid grid-cols-3 sm:grid-cols-5 gap-1">
                {(['Skip', 'Page', 'Figure', 'Column', 'SEQ ID NO'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() =>
                      setBulkState((prev) => ({
                        ...prev,
                        physLocType: mode,
                        physLocVal: mode === 'SEQ ID NO' && !prev.physLocVal ? 'SeqID {x}' : prev.physLocVal,
                      }))
                    }
                    className={`h-8 px-1.5 rounded-md text-xs font-medium border text-center truncate transition-colors cursor-pointer ${
                      bulkState.physLocType === mode
                        ? 'bg-slate-900 text-white border-slate-900 dark:bg-slate-100 dark:text-slate-900 dark:border-slate-100'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100 hover:text-slate-900 dark:bg-[#0d1118] dark:text-slate-400 dark:border-slate-800 dark:hover:bg-slate-800/80 dark:hover:text-slate-200'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {bulkState.physLocType !== 'Skip' && (
                <div className="space-y-1">
                  <div className="flex items-center rounded-md bg-slate-50 dark:bg-[#0d1118] border border-slate-200 dark:border-slate-700/80 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-500/15 overflow-hidden transition-colors">
                    {bulkState.physLocType !== 'SEQ ID NO' && (
                      <span className="px-3 h-9 inline-flex items-center bg-slate-100/80 dark:bg-slate-800/70 text-slate-600 dark:text-slate-400 text-xs font-medium border-r border-slate-200 dark:border-slate-700/80 shrink-0">
                        {bulkState.physLocType}
                      </span>
                    )}
                    <input
                      type="text"
                      value={bulkState.physLocVal}
                      onChange={(e) => setBulkState((prev) => ({ ...prev, physLocVal: e.target.value }))}
                      placeholder={
                        bulkState.physLocType === 'Page'
                          ? 'e.g. 12 or 15-18'
                          : bulkState.physLocType === 'Figure'
                          ? 'e.g. 2A or 3'
                          : bulkState.physLocType === 'Column'
                          ? 'e.g. 4 or 4-5'
                          : 'SeqID {x}'
                      }
                      className="w-full h-9 px-3 bg-transparent text-slate-900 dark:text-slate-100 text-xs font-mono focus:outline-none"
                    />
                  </div>
                  {bulkState.physLocType === 'SEQ ID NO' && (
                    <p className="text-[11px] text-slate-500 dark:text-slate-400">
                      Use <code className="font-mono text-slate-700 dark:text-slate-300">{'{x}'}</code> to substitute each sequence ID.
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Clean inline preview line (no nested card) */}
            {(bulkState.refLocType !== 'Skip' || bulkState.physLocType !== 'Skip') && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800/70 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Col 5: <strong className="font-mono text-slate-800 dark:text-slate-200 font-medium">{refLocPreview}</strong>
                </span>
                <span>
                  Col 6: <strong className="font-mono text-slate-800 dark:text-slate-200 font-medium">{physLocPreview}</strong>
                </span>
              </div>
            )}
          </div>

          {/* 3. Organism Details */}
          <div className="p-5 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                Organism Details
              </h2>
              <a
                href="https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi"
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-medium text-blue-600 dark:text-blue-400 hover:underline inline-flex items-center gap-1"
              >
                <span>NCBI Taxonomy</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-medium text-slate-600 dark:text-slate-400">
                  Organisms (one per line)
                </label>
                <span className="text-[11px] text-slate-400 dark:text-slate-500 font-mono">
                  Name $ Comment
                </span>
              </div>
              <textarea
                rows={3}
                value={bulkState.organismListText}
                onChange={(e) => setBulkState((prev) => ({ ...prev, organismListText: e.target.value }))}
                placeholder={`Homo sapiens $ strain XYZ\nEscherichia coli $ K-12`}
                className="w-full p-2.5 bg-slate-50 hover:bg-white dark:bg-[#0d1118] dark:hover:bg-[#141a26] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 leading-relaxed transition-colors"
              />
            </div>

            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-0.5 text-xs text-slate-700 dark:text-slate-300">
              <span className="text-slate-500 dark:text-slate-400 font-medium">Type:</span>
              {['Synthetic', 'Chimeric', 'Unidentified'].map((type) => {
                const isChecked = bulkState.organismTypes.includes(type);
                return (
                  <label key={type} className="inline-flex items-center gap-2 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={(e) => {
                        if (e.target.checked) {
                          setBulkState((prev) => ({
                            ...prev,
                            organismTypes: [...prev.organismTypes, type],
                          }));
                        } else {
                          setBulkState((prev) => ({
                            ...prev,
                            organismTypes: prev.organismTypes.filter((t) => t !== type),
                          }));
                        }
                      }}
                      className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500/30 cursor-pointer"
                    />
                    <span>{type}</span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* 4. DE Line (Positioned directly below Organism Details per user preference) */}
          <div
            className={`p-5 space-y-2.5 transition-colors ${
              isDeOverLimit ? 'bg-amber-50/40 dark:bg-amber-950/15' : ''
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="bulk-de-line"
                className="text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                DE Line (Description Line)
              </label>

              <span
                className={`text-xs font-mono tabular-nums ${
                  isDeOverLimit
                    ? 'text-amber-600 dark:text-amber-400 font-semibold'
                    : deLength > 60
                    ? 'text-amber-600 dark:text-amber-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {deLength} / 72{isDeOverLimit ? ` (+${Math.abs(deRemaining)})` : ''}
              </span>
            </div>

            <input
              id="bulk-de-line"
              type="text"
              value={bulkState.deBase}
              onChange={(e) => setBulkState((prev) => ({ ...prev, deBase: e.target.value }))}
              placeholder="e.g. Homo sapiens FASL gene, SEQ ID NO: {x}"
              className={`w-full h-9 px-3 bg-slate-50 hover:bg-white dark:bg-[#0d1118] dark:hover:bg-[#141a26] border rounded-md text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:ring-2 transition-colors ${
                isDeOverLimit
                  ? 'border-amber-500 focus:border-amber-500 focus:ring-amber-500/20'
                  : 'border-slate-200 dark:border-slate-700/80 focus:border-blue-500 focus:ring-blue-500/15'
              }`}
            />

            {isDeOverLimit ? (
              <div className="text-amber-700 dark:text-amber-400 flex items-center gap-1.5 text-[11px] font-medium">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span>Exceeds the 72-character Clarivate limit.</span>
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span>
                  Use <code className="font-mono text-slate-700 dark:text-slate-300">{'{x}'}</code> for sequence ID
                </span>
                {deLength > 0 && (
                  <span className="font-mono text-slate-600 dark:text-slate-300 truncate max-w-full">
                    Preview: {bulkState.deBase.replace(/\{x\}/gi, '1')}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* 5. Comments (Positioned directly below DE Line per user preference) */}
          <div className="p-5 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="bulk-comments"
                className="text-xs font-semibold text-slate-900 dark:text-slate-100"
              >
                Comments
              </label>
              <button
                type="button"
                onClick={() => {
                  setBulkState((prev) => ({
                    ...prev,
                    commentsBase:
                      (prev.commentsBase ? prev.commentsBase + ' ' : '') +
                      'The present sequence is SEQ ID NO: {x} (see {seqid:{x}}).',
                  }));
                }}
                className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-medium cursor-pointer"
              >
                + Insert {'{seqid:{x}}'}
              </button>
            </div>

            <textarea
              id="bulk-comments"
              rows={3}
              value={bulkState.commentsBase}
              onChange={(e) => setBulkState((prev) => ({ ...prev, commentsBase: e.target.value }))}
              placeholder="e.g. The present sequence is SEQ ID NO: {x} (see {seqid:{x}})..."
              className="w-full p-2.5 bg-slate-50 hover:bg-white dark:bg-[#0d1118] dark:hover:bg-[#141a26] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 font-mono text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 leading-relaxed transition-colors"
            />
          </div>
        </section>

        {/* Right Panel: Thesaurus Keywords Indexing */}
        <section className="xl:col-span-7 bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800/90 rounded-lg divide-y divide-slate-200/80 dark:divide-slate-800/80">
          {/* Panel Header */}
          <div className="px-5 sm:px-6 py-4 flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Thesaurus Keywords Indexing
            </h2>
            <span className="text-[11px] text-slate-500 dark:text-slate-400">
              Unlisted terms auto-prefix with <code className="font-mono">@</code>
            </span>
          </div>

          {/* 1. Disease Keywords (Col 7) */}
          <div className="p-5 sm:p-6 space-y-3" ref={diseaseContainerRef}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Disease Keywords <span className="font-normal text-slate-400 dark:text-slate-500">(Col 7)</span>
                </h3>
                {bulkState.diseaseKeywords.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setBulkState((prev) => ({ ...prev, diseaseKeywords: [] }))}
                    className="text-[11px] text-slate-400 hover:text-rose-600 dark:hover:text-rose-400 transition-colors cursor-pointer"
                  >
                    Clear
                  </button>
                )}
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={bulkState.includeDiseaseActivity}
                  onChange={(e) =>
                    setBulkState((prev) => ({
                      ...prev,
                      includeDiseaseActivity: e.target.checked,
                    }))
                  }
                  className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500/30 cursor-pointer"
                />
                <span>Include /activity qualifier</span>
              </label>
            </div>

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              {bulkState.includeDiseaseActivity
                ? 'Registered therapeutic activity is appended automatically (e.g. cancer /cytostatic).'
                : 'Disease-only mode: terms are saved without therapeutic activity qualifiers.'}
            </p>

            <div className="relative">
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={diseaseSearch}
                    onChange={(e) => {
                      setDiseaseSearch(e.target.value);
                      setIsDiseaseOpen(true);
                    }}
                    onFocus={() => setIsDiseaseOpen(true)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        if (diseaseSearch.trim()) {
                          if (
                            filteredDiseaseSuggestions.length > 0 &&
                            filteredDiseaseSuggestions[0].original.toLowerCase() === diseaseSearch.trim().toLowerCase()
                          ) {
                            const item = filteredDiseaseSuggestions[0];
                            const toAdd =
                              bulkState.includeDiseaseActivity && item.activity
                                ? `${item.original} /${item.activity}`
                                : item.original;
                            handleAddKeyword(toAdd, 'diseaseKeywords');
                          } else {
                            handleAddKeyword(diseaseSearch.trim(), 'diseaseKeywords');
                          }
                          setDiseaseSearch('');
                          setIsDiseaseOpen(false);
                        }
                      } else if (e.key === 'Escape') {
                        setIsDiseaseOpen(false);
                      }
                    }}
                    placeholder="Search disease terms or type a custom keyword..."
                    className="w-full h-9 pl-8.5 pr-8 bg-slate-50 hover:bg-white dark:bg-[#0d1118] dark:hover:bg-[#141a26] border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-900 dark:text-slate-100 placeholder-slate-400 dark:placeholder-slate-500 text-xs focus:outline-none focus:bg-white dark:focus:bg-[#0d1118] focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-colors"
                  />
                  {diseaseSearch && (
                    <button
                      type="button"
                      onMouseDown={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setDiseaseSearch('');
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setDiseaseSearch('');
                      }}
                      className="absolute inset-y-0 right-0 pr-2.5 flex items-center text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer"
                      aria-label="Clear search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                <select
                  value=""
                  aria-label="Browse Disease Keywords"
                  onChange={(e) => {
                    if (e.target.value) {
                      const base = e.target.value.split('/')[0].trim();
                      const entry = termMap.get(base.toLowerCase());
                      const act =
                        entry?.activity || (e.target.value.includes('/') ? e.target.value.split('/')[1].trim() : '');
                      const toAdd = bulkState.includeDiseaseActivity && act ? `${base} /${act}` : base;
                      handleAddKeyword(toAdd, 'diseaseKeywords');
                    }
                  }}
                  className="w-full sm:w-32 h-9 px-2.5 bg-white hover:bg-slate-50 dark:bg-[#161c28] dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700/80 rounded-md text-slate-700 dark:text-slate-200 text-xs focus:outline-none focus:border-blue-500 cursor-pointer shrink-0 transition-colors"
                >
                  <option value="">Browse...</option>
                  {dropdownChoices.Disease.map((item) => (
                    <option key={item} value={item}>
                      {item}
                    </option>
                  ))}
                </select>
              </div>

              {isDiseaseOpen && (
                <div className="absolute z-30 left-0 right-0 mt-1.5 max-h-60 overflow-y-auto bg-white dark:bg-[#141923] border border-slate-200 dark:border-slate-700/90 rounded-lg shadow-lg py-1 text-xs divide-y divide-slate-100 dark:divide-slate-800/80">
                  <div className="px-3 py-1.5 text-[11px] font-medium text-slate-500 dark:text-slate-400 bg-slate-50/80 dark:bg-[#0e131c] flex items-center justify-between">
                    <span>Disease terms ({filteredDiseaseSuggestions.length})</span>
                    <span className="font-mono text-[10px]">Enter to add</span>
                  </div>

                  {filteredDiseaseSuggestions.map((item) => {
                    const displayTerm = item.original;
                    const hasAct = !!item.activity;
                    const willOutput =
                      bulkState.includeDiseaseActivity && hasAct ? `${displayTerm} /${item.activity}` : displayTerm;

                    return (
                      <button
                        key={displayTerm}
                        type="button"
                        onClick={() => {
                          handleAddKeyword(willOutput, 'diseaseKeywords');
                          setDiseaseSearch('');
                          setIsDiseaseOpen(false);
                        }}
                        className="w-full text-left px-3 py-2 hover:bg-slate-50 dark:hover:bg-slate-800/70 flex items-center justify-between gap-2 group transition-colors cursor-pointer"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-medium text-slate-900 dark:text-slate-100 truncate">
                            {displayTerm}
                          </span>
                          {hasAct && (
                            <span
                              className={`text-[11px] font-mono ${
                                bulkState.includeDiseaseActivity
                                  ? 'text-emerald-700 dark:text-emerald-400'
                                  : 'text-slate-400 line-through'
                              }`}
                            >
                              /{item.activity}
                            </span>
                          )}
                        </div>
                        <Plus className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-600 dark:group-hover:text-blue-400 shrink-0" />
                      </button>
                    );
                  })}

                  {diseaseSearch.trim() && (
                    <button
                      type="button"
                      onClick={() => {
                        handleAddKeyword(diseaseSearch.trim(), 'diseaseKeywords');
                        setDiseaseSearch('');
                        setIsDiseaseOpen(false);
                      }}
                      className="w-full text-left px-3 py-2 bg-amber-50/70 hover:bg-amber-50 dark:bg-amber-950/30 dark:hover:bg-amber-950/50 text-amber-900 dark:text-amber-300 flex items-center justify-between gap-2 transition-colors cursor-pointer"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <Plus className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
                        <span>
                          Add custom term <strong className="font-mono">@{diseaseSearch.trim().replace(/^@+/, '')}</strong>
                        </span>
                      </span>
                      <span className="text-[11px] text-amber-700 dark:text-amber-400">Custom</span>
                    </button>
                  )}

                  {filteredDiseaseSuggestions.length === 0 && !diseaseSearch.trim() && (
                    <div className="px-3 py-3 text-center text-slate-400 text-xs">
                      Start typing to search disease terms.
                    </div>
                  )}
                </div>
              )}
            </div>

            {bulkState.diseaseKeywords.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-0.5">
                {bulkState.diseaseKeywords.map((kw) => (
                  <span
                    key={kw}
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono border ${CHIP_TONES.emerald}`}
                  >
                    <span>{kw}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveKeyword(kw, 'diseaseKeywords')}
                      className="opacity-65 hover:opacity-100 cursor-pointer"
                      aria-label={`Remove ${kw}`}
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          {/* 2. Technology Focus & Descriptors (Col 9) */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Technology Focus &amp; Descriptors{' '}
                  <span className="font-normal text-slate-400 dark:text-slate-500">(Col 9)</span>
                </h3>
                {totalTechCount > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {totalTechCount} selected
                  </span>
                )}
              </div>

              {/* Quiet Underline/Text Tab Switcher */}
              <div className="flex items-center gap-1 text-xs">
                {(
                  [
                    { id: 'tech', label: 'Tech Focus', count: bulkState.techKeywords.length },
                    { id: 'uncat', label: 'Descriptors', count: bulkState.uncatKeywords.length },
                    { id: 'all', label: 'Both', count: null },
                  ] as const
                ).map((tab) => {
                  const isActive = activeTechTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTechTab(tab.id)}
                      className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        isActive
                          ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                          : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/70'
                      }`}
                    >
                      <span>{tab.label}</span>
                      {tab.count !== null && tab.count > 0 && (
                        <span className="font-mono tabular-nums text-[10px] opacity-80">{tab.count}</span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-4">
              {(activeTechTab === 'tech' || activeTechTab === 'all') && (
                <KeywordFieldInput
                  label="Technology Focus Keywords"
                  field="techKeywords"
                  categoryLabel="Tech"
                  choices={dropdownChoices.Tech}
                  selectedKeywords={bulkState.techKeywords}
                  onAddKeyword={handleAddKeyword}
                  onRemoveKeyword={handleRemoveKeyword}
                  termMap={termMap}
                  placeholder="Search tech keywords (e.g. CRISPR, antibody, cell culture)..."
                  chipTone="blue"
                />
              )}

              {(activeTechTab === 'uncat' || activeTechTab === 'all') && (
                <KeywordFieldInput
                  label="General Descriptors"
                  field="uncatKeywords"
                  categoryLabel="Descriptor"
                  choices={dropdownChoices.Uncategorised}
                  selectedKeywords={bulkState.uncatKeywords}
                  onAddKeyword={handleAddKeyword}
                  onRemoveKeyword={handleRemoveKeyword}
                  termMap={termMap}
                  placeholder="Search descriptors (e.g. synthetic construct, mutant, variant)..."
                  chipTone="slate"
                />
              )}
            </div>

            {hasHiddenTechTerms && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70 space-y-2">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  All active Col 9 terms ({totalTechCount})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ...bulkState.techKeywords.map((k) => ({ text: k, field: 'techKeywords' as const, tone: 'blue' as const })),
                    ...bulkState.uncatKeywords.map((k) => ({ text: k, field: 'uncatKeywords' as const, tone: 'slate' as const })),
                  ].map(({ text, field, tone }) => (
                    <span
                      key={`${field}-${text}`}
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono border ${CHIP_TONES[tone]}`}
                    >
                      <span>{text}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(text, field)}
                        className="opacity-65 hover:opacity-100 cursor-pointer"
                        aria-label={`Remove ${text}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* 3. Sequence Specific Fields (Col 8) */}
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-baseline gap-2">
                <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                  Sequence Specific Fields{' '}
                  <span className="font-normal text-slate-400 dark:text-slate-500">(Col 8)</span>
                </h3>
                {totalSsCount > 0 && (
                  <span className="text-[11px] font-mono tabular-nums text-slate-500 dark:text-slate-400">
                    {totalSsCount} selected
                  </span>
                )}
              </div>

              <label
                className="inline-flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300 cursor-pointer select-none"
                title="Retain original symbol alongside preferred term for Gene Symbols and Protein Targets"
              >
                <input
                  type="checkbox"
                  checked={bulkState.keepOriginalSS}
                  onChange={(e) => setBulkState((prev) => ({ ...prev, keepOriginalSS: e.target.checked }))}
                  className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-700 text-blue-600 focus:ring-blue-500/30 cursor-pointer"
                />
                <span>Retain original (Gene &amp; Protein)</span>
              </label>
            </div>

            {ssKwWarning && (
              <div className="flex items-start gap-2.5 p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/70 rounded-md text-amber-900 dark:text-amber-200 text-xs">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <p className="flex-1 leading-relaxed">{ssKwWarning}</p>
                <button
                  type="button"
                  onClick={() => setSsKwWarning(null)}
                  className="text-amber-600 hover:text-amber-800 dark:text-amber-400 cursor-pointer"
                  aria-label="Dismiss warning"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Preferred synonyms apply automatically; Gene and Protein terms can retain original symbols when enabled.
            </p>

            {/* Clean Sub-Category Selector */}
            <div className="flex flex-wrap items-center gap-1 text-xs">
              {(
                [
                  { id: 'ss', label: 'SS Terms', count: bulkState.ssKeywords.length },
                  { id: 'gene', label: 'Gene Symbols', count: bulkState.geneKeywords.length },
                  { id: 'protein', label: 'Protein Targets', count: bulkState.proteinKeywords.length },
                  { id: 'all', label: 'All 3', count: null },
                ] as const
              ).map((tab) => {
                const isActive = activeSsTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveSsTab(tab.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      isActive
                        ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                        : 'text-slate-500 hover:text-slate-900 hover:bg-slate-100 dark:text-slate-400 dark:hover:text-slate-200 dark:hover:bg-slate-800/70'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {tab.count !== null && tab.count > 0 && (
                      <span className="font-mono tabular-nums text-[10px] opacity-80">{tab.count}</span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="space-y-4">
              {(activeSsTab === 'ss' || activeSsTab === 'all') && (
                <KeywordFieldInput
                  label="Sequence Specific Keywords"
                  field="ssKeywords"
                  categoryLabel="SS"
                  choices={dropdownChoices.SS}
                  selectedKeywords={bulkState.ssKeywords}
                  onAddKeyword={handleAddKeyword}
                  onRemoveKeyword={handleRemoveKeyword}
                  termMap={termMap}
                  placeholder="Search SS terms (e.g. PCR, siRNA, @antibody, @heavy chain)..."
                  chipTone="blue"
                />
              )}

              {(activeSsTab === 'gene' || activeSsTab === 'all') && (
                <KeywordFieldInput
                  label="Gene Symbols"
                  field="geneKeywords"
                  categoryLabel="Gene"
                  choices={dropdownChoices.Gene}
                  selectedKeywords={bulkState.geneKeywords}
                  onAddKeyword={handleAddKeyword}
                  onRemoveKeyword={handleRemoveKeyword}
                  termMap={termMap}
                  placeholder="Search gene symbols (e.g. BRCA1, EGFR, TP53, FASL)..."
                  chipTone="amber"
                />
              )}

              {(activeSsTab === 'protein' || activeSsTab === 'all') && (
                <KeywordFieldInput
                  label="Protein Targets"
                  field="proteinKeywords"
                  categoryLabel="Protein"
                  choices={dropdownChoices.Protein}
                  selectedKeywords={bulkState.proteinKeywords}
                  onAddKeyword={handleAddKeyword}
                  onRemoveKeyword={handleRemoveKeyword}
                  termMap={termMap}
                  placeholder="Search protein targets (e.g. insulin, CD4, TNF, interferon)..."
                  chipTone="violet"
                />
              )}
            </div>

            {hasHiddenSsTerms && (
              <div className="pt-3 border-t border-slate-100 dark:border-slate-800/70 space-y-2">
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  All active Col 8 terms ({totalSsCount})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    ...bulkState.ssKeywords.map((k) => ({ text: k, field: 'ssKeywords' as const, tone: 'blue' as const })),
                    ...bulkState.geneKeywords.map((k) => ({ text: k, field: 'geneKeywords' as const, tone: 'amber' as const })),
                    ...bulkState.proteinKeywords.map((k) => ({ text: k, field: 'proteinKeywords' as const, tone: 'violet' as const })),
                  ].map(({ text, field, tone }) => (
                    <span
                      key={`${field}-${text}`}
                      className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-mono border ${CHIP_TONES[tone]}`}
                    >
                      <span>{text}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveKeyword(text, field)}
                        className="opacity-65 hover:opacity-100 cursor-pointer"
                        aria-label={`Remove ${text}`}
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Subtle Unboxed Bottom Action Row */}
      <div className="pt-2 border-t border-slate-200/80 dark:border-slate-800/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Writes pending changes to{' '}
          <strong className="font-mono tabular-nums text-slate-800 dark:text-slate-200 font-semibold">
            {targetCount}
          </strong>{' '}
          sequence{targetCount === 1 ? '' : 's'} in the Master Grid.
        </span>
        <div className="flex items-center gap-2 justify-end">
          <button
            type="button"
            onClick={handleResetForm}
            className="h-9 px-3.5 rounded-md text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-950 dark:hover:text-white bg-white dark:bg-[#111620] hover:bg-slate-50 dark:hover:bg-slate-800/80 border border-slate-200 dark:border-slate-700/80 transition-colors cursor-pointer"
          >
            Reset Form
          </button>
          <button
            type="button"
            onClick={onApplyEdits}
            className="h-9 inline-flex items-center gap-1.5 px-4 rounded-md bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-medium transition-colors cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Apply to Sequences</span>
          </button>
        </div>
      </div>
    </div>
  );
};
