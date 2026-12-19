import React from 'react';
import { Dna, Terminal, BookOpen, Download, Upload, AlertCircle, Sun, Moon } from 'lucide-react';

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
}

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
}) => {
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onImportCSV(e.target.files[0]);
      e.target.value = '';
    }
  };

  const navItems: { id: 'setup' | 'bulk' | 'grid'; label: string; count?: number; warn?: boolean }[] = [
    { id: 'setup', label: 'Setup' },
    { id: 'bulk', label: 'Bulk Editor' },
    { id: 'grid', label: 'Master Grid', count: totalSequences, warn: invalidDECount > 0 },
  ];

  return (
    <header className="sticky top-0 z-40 bg-white/95 dark:bg-[#0e121a]/95 backdrop-blur-sm border-b border-slate-200 dark:border-slate-800/90 text-slate-900 dark:text-slate-100 transition-colors duration-150">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-14 gap-4">
          {/* Left: Clean Brand Lockup */}
          <div className="flex items-center gap-6 min-w-0">
            <button
              type="button"
              onClick={() => setActiveTab('bulk')}
              className="flex items-center gap-2.5 shrink-0 cursor-pointer text-left focus:outline-none group"
            >
              <Dna className="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0" />
              <span className="font-semibold text-[15px] tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap">
                Clarivate Geneseq
              </span>
            </button>

            {/* Desktop Primary Navigation Tabs */}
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

          {/* Right: Quiet Utility Actions + Single Primary CTA */}
          <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              className="hidden"
              onChange={handleFileChange}
            />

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

            <div className="h-4 w-px bg-slate-200 dark:bg-slate-800 mx-1 hidden sm:block" aria-hidden="true" />

            <button
              type="button"
              onClick={onExportCSV}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-md bg-blue-600 hover:bg-blue-700 dark:bg-blue-600 dark:hover:bg-blue-500 text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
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
