import React from 'react';
import { X, BookOpen, ExternalLink } from 'lucide-react';

interface GeneseqRulesModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const GeneseqRulesModal: React.FC<GeneseqRulesModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 backdrop-blur-xs p-4">
      <div className="bg-white dark:bg-[#111620] border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100 rounded-lg w-full max-w-2xl max-h-[85vh] flex flex-col shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BookOpen className="w-4 h-4 text-slate-500 dark:text-slate-400 shrink-0" />
            <div>
              <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Clarivate Geneseq Indexing Guidelines
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Standard formatting rules enforced across the workspace.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 p-1.5 rounded-md hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content (Clean Hairline-Separated Reference List) */}
        <div className="flex-1 overflow-y-auto px-5 divide-y divide-slate-200/80 dark:divide-slate-800/80 text-xs">
          <div className="py-4 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              1. Description Line (DE Line) — 72-Character Limit
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              The DE line must never exceed <strong className="text-slate-800 dark:text-slate-200">72 characters</strong>. Both the Bulk Editor and Master Grid monitor line length live and flag entries exceeding 72 characters.
            </p>
            <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300 pt-0.5">
              Example: Homo sapiens FASL gene, SEQ ID NO: 3
            </p>
          </div>

          <div className="py-4 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              2. Preferred Terms &amp; USE ALSO Mappings
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Controlled vocabulary terms with a Preferred Term are automatically substituted, and associated USE ALSO terms are appended.
            </p>
            <ul className="text-slate-600 dark:text-slate-400 space-y-1 pt-1 list-disc pl-4">
              <li>
                <strong className="text-slate-800 dark:text-slate-200">Gene &amp; Protein Targets (Col 8):</strong> Optionally retain both original symbol and preferred term.
              </li>
              <li>
                <strong className="text-slate-800 dark:text-slate-200">SSKW, Descriptors, Tech Focus, Disease:</strong> Replaced strictly with the Preferred Term.
              </li>
              <li>
                <strong className="text-slate-800 dark:text-slate-200">Descriptors:</strong> Routed alongside Technology Focus into Column 9.
              </li>
            </ul>
          </div>

          <div className="py-4 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              3. Custom &amp; Structural Terms (@ Prefix)
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Terms outside Clarivate&rsquo;s controlled vocabulary — as well as approved antibody and structural terms used in SSKW (such as <code className="font-mono">@antibody</code>, <code className="font-mono">@heavy chain</code>, <code className="font-mono">@light chain variable region</code>, <code className="font-mono">@nanobody</code>) — are prefixed with <code className="font-mono">@</code> automatically.
            </p>
          </div>

          <div className="py-4 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              4. Multiple Organisms &amp; Strain Comments
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              Multiple organisms are serialized with semicolons (<code className="font-mono">;</code>), separating organism name from strain or comment with a dollar sign (<code className="font-mono">$</code>).
            </p>
            <p className="font-mono text-[11px] text-slate-700 dark:text-slate-300 pt-0.5">
              Homo sapiens$strain XYZ;Teschovirus A$;Escherichia coli$K-12
            </p>
          </div>

          <div className="py-4 space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-slate-100">
              5. Sequence Location Precedence
            </h3>
            <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
              When citing sequence mentions, follow standard precedence: <strong className="text-slate-800 dark:text-slate-200">Claim</strong> &gt; <strong className="text-slate-800 dark:text-slate-200">Example</strong> &gt; <strong className="text-slate-800 dark:text-slate-200">Disclosure Y</strong> &gt; <strong className="text-slate-800 dark:text-slate-200">Features</strong>.
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0d1118] flex items-center justify-between gap-3">
          <a
            href="https://www.ncbi.nlm.nih.gov/Taxonomy/Browser/wwwtax.cgi"
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            <span>Open NCBI Taxonomy Browser</span>
            <ExternalLink className="w-3.5 h-3.5" />
          </a>

          <button
            type="button"
            onClick={onClose}
            className="h-8 px-3.5 bg-white hover:bg-slate-50 dark:bg-[#161c28] dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 text-xs font-medium rounded-md transition-colors border border-slate-200 dark:border-slate-700/80 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
