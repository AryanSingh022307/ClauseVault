import {
  BarChart3,
  FileText,
  FolderKanban,
  LayoutDashboard,
  MessageSquareText,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  X,
} from 'lucide-react';
import type { CorpusStats } from '../types';

export type NavView = 'dashboard' | 'documents' | 'chat' | 'evaluation' | 'settings';

interface SidebarNavProps {
  activeView: NavView;
  stats: CorpusStats;
  selectedDocCount: number;
  collapsed: boolean;
  mobileOpen: boolean;
  onToggleCollapse: () => void;
  onSelectView: (view: NavView) => void;
  onCloseMobile: () => void;
}

const NAV_ITEMS: Array<{
  id: NavView;
  label: string;
  icon: typeof LayoutDashboard;
}> = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'documents', label: 'Documents', icon: FolderKanban },
  { id: 'chat', label: 'AI Assistant', icon: MessageSquareText },
  { id: 'evaluation', label: 'Evaluation', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function SidebarNav({
  activeView,
  stats,
  selectedDocCount,
  collapsed,
  mobileOpen,
  onToggleCollapse,
  onSelectView,
  onCloseMobile,
}: SidebarNavProps) {
  const renderSidebar = (isMobile = false) => {
    const isCompact = collapsed && !isMobile;

    return (
      <div
        className={`flex flex-col h-full bg-[#101828] text-slate-200 border-r border-slate-800/90 transition-[width] duration-200 ease-out shrink-0 ${
          isCompact ? 'w-[72px]' : 'w-64'
        }`}
      >
        {/* Brand Header */}
        <div
          className={`h-14 px-4 flex items-center border-b border-white/10 shrink-0 ${
            isCompact ? 'justify-center' : 'justify-between'
          }`}
        >
          <button
            type="button"
            onClick={() => {
              onSelectView('dashboard');
              onCloseMobile();
            }}
            className="flex items-center gap-2.5 text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-indigo-400 rounded-lg"
            title="ClauseVault Overview"
          >
            <svg
              width="28"
              height="28"
              viewBox="0 0 28 28"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
              className="shrink-0"
            >
              <defs>
                <linearGradient id="cv-grad" x1="0" y1="0" x2="28" y2="28" gradientUnits="userSpaceOnUse">
                  <stop stopColor="#6366F1" />
                  <stop offset="1" stopColor="#7C3AED" />
                </linearGradient>
              </defs>
              <rect width="28" height="28" rx="7" fill="url(#cv-grad)" />
              <path
                d="M9 9.5C9 8.67157 9.67157 8 10.5 8H17.5C18.3284 8 19 8.67157 19 9.5V18.5C19 19.3284 18.3284 20 17.5 20H10.5C9.67157 20 9 19.3284 9 18.5V9.5Z"
                stroke="white"
                strokeWidth="1.6"
              />
              <path
                d="M11.75 12H16.25M11.75 14.5H16.25M11.75 17H14.5"
                stroke="white"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
            {!isCompact && (
              <span className="text-[15px] font-bold tracking-tight text-white whitespace-nowrap">
                ClauseVault
              </span>
            )}
          </button>

          {!isCompact && !isMobile && (
            <button
              type="button"
              onClick={onToggleCollapse}
              className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-md transition-colors cursor-pointer"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="w-4 h-4" />
            </button>
          )}

          {isMobile && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="p-1.5 text-slate-400 hover:text-white rounded-md cursor-pointer"
              aria-label="Close navigation menu"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Navigation Links */}
        <nav className="flex-1 px-2.5 py-4 space-y-1 overflow-y-auto" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = activeView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectView(item.id);
                  onCloseMobile();
                }}
                title={isCompact ? item.label : undefined}
                className={`w-full flex items-center rounded-lg text-[13px] font-medium transition-colors cursor-pointer whitespace-nowrap ${
                  isCompact ? 'justify-center px-2 py-2.5' : 'justify-between px-3 py-2'
                } ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-white/8'
                }`}
              >
                <span className={`flex items-center min-w-0 ${isCompact ? '' : 'gap-2.5'}`}>
                  <Icon
                    className={`w-4 h-4 shrink-0 ${
                      isActive ? 'text-white' : 'text-slate-400'
                    }`}
                  />
                  {!isCompact && <span className="truncate">{item.label}</span>}
                </span>

                {!isCompact && item.id === 'documents' && stats.readyDocumentCount > 0 && (
                  <span
                    className={`text-[11px] font-mono tabular-nums ${
                      isActive ? 'text-indigo-100' : 'text-slate-400'
                    }`}
                  >
                    {stats.readyDocumentCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Expand Button when Collapsed */}
        {isCompact && !isMobile && (
          <div className="px-2.5 pb-3 flex justify-center">
            <button
              type="button"
              onClick={onToggleCollapse}
              className="w-full flex items-center justify-center p-2.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Vector Index Summary Footer */}
        {!isCompact && (
          <div className="p-3.5 m-2.5 rounded-xl bg-white/[0.04] border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="inline-flex items-center gap-1.5 font-medium text-slate-200">
                <FileText className="w-3.5 h-3.5 text-indigo-400 shrink-0" />
                <span>Vector Index</span>
              </span>
              <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                {stats.embeddingDimensions ? `${stats.embeddingDimensions}d` : 'Idle'}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2 text-xs pt-0.5">
              <div>
                <div className="text-[10px] text-slate-400">Docs</div>
                <div className="font-mono font-semibold text-white tabular-nums">
                  {stats.readyDocumentCount}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Pages</div>
                <div className="font-mono font-semibold text-white tabular-nums">
                  {stats.totalPages}
                </div>
              </div>
              <div>
                <div className="text-[10px] text-slate-400">Chunks</div>
                <div className="font-mono font-semibold text-white tabular-nums">
                  {stats.totalChunks}
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-white/10 text-[11px] text-slate-400 truncate">
              {stats.readyDocumentCount === 0
                ? 'Upload PDFs to begin'
                : selectedDocCount > 0
                ? `Scoped: ${selectedDocCount} of ${stats.readyDocumentCount} PDFs`
                : `Scope: All ${stats.readyDocumentCount} PDFs`}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <>
      <aside className="hidden lg:flex h-screen sticky top-0 shrink-0 z-20">
        {renderSidebar(false)}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/60 backdrop-blur-[1px]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 flex h-full">{renderSidebar(true)}</div>
        </div>
      )}
    </>
  );
}
