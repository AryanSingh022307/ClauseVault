import { useEffect, useRef, useState } from 'react';
import {
  Bell,
  ChevronRight,
  FileText,
  Loader2,
  Menu,
  MessageSquareText,
  Search,
  Settings,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import type { CorpusStats, DocumentSummary, WorkspaceActivity } from '../types';
import type { NavView } from './SidebarNav';

interface TopBarProps {
  activeView: NavView;
  documents: DocumentSummary[];
  stats: CorpusStats;
  activities: WorkspaceActivity[];
  isUploading: boolean;
  onOpenMobileMenu: () => void;
  onNavigate: (view: NavView) => void;
  onTriggerUpload: () => void;
  onSearchSelectDocument: (filename: string) => void;
  onSearchAskQuestion: (question: string) => void;
  onMarkAllRead: () => void;
  onClearActivities: () => void;
  onClearChat: () => void;
}

const VIEW_TITLES: Record<NavView, string> = {
  dashboard: 'Overview',
  documents: 'Documents',
  chat: 'AI Assistant',
  evaluation: 'Evaluation',
  settings: 'Settings',
};

export function TopBar({
  activeView,
  documents,
  stats,
  activities,
  isUploading,
  onOpenMobileMenu,
  onNavigate,
  onTriggerUpload,
  onSearchSelectDocument,
  onSearchAskQuestion,
  onMarkAllRead,
  onClearActivities,
  onClearChat,
}: TopBarProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const searchBoxRef = useRef<HTMLDivElement | null>(null);
  const notifRef = useRef<HTMLDivElement | null>(null);
  const profileRef = useRef<HTMLDivElement | null>(null);

  const unreadCount = activities.filter((a) => !a.read).length;

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchFocused(false);
        setNotifOpen(false);
        setProfileOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (searchBoxRef.current && !searchBoxRef.current.contains(target)) {
        setSearchFocused(false);
      }
      if (notifRef.current && !notifRef.current.contains(target)) {
        setNotifOpen(false);
      }
      if (profileRef.current && !profileRef.current.contains(target)) {
        setProfileOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const trimmedSearch = searchTerm.trim();
  const matchedDocs = trimmedSearch
    ? documents
        .filter((d) =>
          d.filename.toLowerCase().includes(trimmedSearch.toLowerCase())
        )
        .slice(0, 5)
    : [];

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmedSearch) return;
    if (matchedDocs.length > 0) {
      onSearchSelectDocument(matchedDocs[0].filename);
    } else if (stats.totalChunks > 0) {
      onSearchAskQuestion(trimmedSearch);
    } else {
      onNavigate('documents');
    }
    setSearchFocused(false);
    setSearchTerm('');
  };

  return (
    <header className="h-14 bg-white border-b border-slate-200/90 px-4 sm:px-6 flex items-center justify-between gap-4 shrink-0 sticky top-0 z-10">
      {/* Left: Mobile Trigger + Breadcrumbs */}
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg border border-slate-200 cursor-pointer"
          aria-label="Open navigation menu"
        >
          <Menu className="w-4 h-4" />
        </button>

        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs min-w-0">
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className="text-slate-500 hover:text-slate-900 font-medium transition-colors cursor-pointer hidden sm:inline whitespace-nowrap"
          >
            ClauseVault
          </button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-300 hidden sm:inline shrink-0" />
          <span className="font-semibold text-slate-900 truncate whitespace-nowrap">
            {VIEW_TITLES[activeView]}
          </span>
        </nav>
      </div>

      {/* Right: Global Search + Notifications + Profile + Upload CTA */}
      <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
        {/* Global Search */}
        <div ref={searchBoxRef} className="relative hidden md:block w-64 lg:w-72">
          <form onSubmit={handleSearchSubmit}>
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              ref={searchInputRef}
              type="text"
              value={searchTerm}
              onFocus={() => setSearchFocused(true)}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setSearchFocused(true);
              }}
              placeholder="Search PDFs or ask AI..."
              className="w-full pl-8 pr-12 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-indigo-500 transition-colors"
            />
            <span className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[10px] font-mono text-slate-400 pointer-events-none">
              ⌘K
            </span>
          </form>

          {searchFocused && trimmedSearch.length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
              {matchedDocs.length > 0 && (
                <div className="p-1.5 border-b border-slate-100">
                  <div className="px-2 py-1 text-[10px] font-semibold text-slate-400">
                    Matching Documents
                  </div>
                  {matchedDocs.map((doc) => (
                    <button
                      key={doc.id}
                      type="button"
                      onClick={() => {
                        onSearchSelectDocument(doc.filename);
                        setSearchFocused(false);
                        setSearchTerm('');
                      }}
                      className="w-full flex items-center justify-between gap-2 px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-900 rounded-md cursor-pointer"
                    >
                      <span className="flex items-center gap-2 min-w-0">
                        <FileText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                        <span className="truncate font-medium">{doc.filename}</span>
                      </span>
                      <span className="font-mono text-[10px] text-slate-400 shrink-0">
                        {doc.pageCount}p
                      </span>
                    </button>
                  ))}
                </div>
              )}

              <div className="p-1.5">
                <button
                  type="button"
                  disabled={stats.totalChunks === 0}
                  onClick={() => {
                    onSearchAskQuestion(trimmedSearch);
                    setSearchFocused(false);
                    setSearchTerm('');
                  }}
                  className="w-full flex items-center gap-2 px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-indigo-50 hover:text-indigo-900 rounded-md cursor-pointer disabled:opacity-50"
                >
                  <MessageSquareText className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                  <span className="truncate">
                    {stats.totalChunks > 0
                      ? `Ask AI Assistant: "${trimmedSearch}"`
                      : 'Index PDFs first to ask AI Assistant'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Notifications Bell */}
        <div ref={notifRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setNotifOpen((prev) => !prev);
              setProfileOpen(false);
            }}
            className="relative p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            aria-label="Workspace notifications"
            title="Notifications"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-indigo-600" />
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-1.5 w-80 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
              <div className="px-3.5 py-2.5 border-b border-slate-100 flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  Workspace Activity
                </span>
                <div className="flex items-center gap-2.5 text-[11px]">
                  {unreadCount > 0 && (
                    <button
                      type="button"
                      onClick={onMarkAllRead}
                      className="text-indigo-600 hover:underline font-medium cursor-pointer"
                    >
                      Mark read
                    </button>
                  )}
                  {activities.length > 0 && (
                    <button
                      type="button"
                      onClick={onClearActivities}
                      className="text-slate-500 hover:text-slate-800 cursor-pointer"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>

              <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                {activities.length === 0 ? (
                  <div className="p-5 text-center text-xs text-slate-500">
                    No notifications yet. Upload PDFs, query documents, or run an evaluation to see live events.
                  </div>
                ) : (
                  activities.slice(0, 10).map((item) => (
                    <div
                      key={item.id}
                      className={`px-3.5 py-2.5 text-xs space-y-0.5 ${
                        !item.read ? 'bg-indigo-50/40' : 'bg-white'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900 truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] font-mono text-slate-400 shrink-0 tabular-nums">
                          {new Date(item.timestamp).toLocaleTimeString([], {
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </span>
                      </div>
                      <p className="text-[11px] text-slate-600 leading-snug">
                        {item.detail}
                      </p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Profile / Workspace Menu */}
        <div ref={profileRef} className="relative">
          <button
            type="button"
            onClick={() => {
              setProfileOpen((prev) => !prev);
              setNotifOpen(false);
            }}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200/80 border border-slate-200 text-slate-700 flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Workspace profile and quick actions"
            title="Workspace menu"
          >
            <User className="w-4 h-4" />
          </button>

          {profileOpen && (
            <div className="absolute right-0 mt-1.5 w-60 bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden z-30">
              <div className="px-3.5 py-2.5 border-b border-slate-100">
                <div className="text-xs font-semibold text-slate-900">
                  LegalTech Workspace
                </div>
                <div className="text-[11px] font-mono text-slate-500 tabular-nums mt-0.5">
                  {stats.readyDocumentCount} docs · {stats.totalChunks} chunks indexed
                </div>
              </div>

              <div className="p-1.5 space-y-0.5 text-xs">
                <button
                  type="button"
                  onClick={() => {
                    onNavigate('settings');
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  <Settings className="w-3.5 h-3.5 text-slate-500" />
                  <span>Pipeline &amp; Workspace Settings</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onClearChat();
                    setProfileOpen(false);
                  }}
                  className="w-full flex items-center gap-2 px-2.5 py-1.5 text-slate-700 hover:bg-slate-100 rounded-md cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5 text-slate-500" />
                  <span>Clear Conversation History</span>
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Primary Upload Action */}
        <button
          type="button"
          onClick={onTriggerUpload}
          disabled={isUploading}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer disabled:opacity-50 shadow-xs"
        >
          {isUploading ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Upload className="w-3.5 h-3.5" />
          )}
          <span>{isUploading ? 'Indexing...' : 'Upload PDFs'}</span>
        </button>
      </div>
    </header>
  );
}
