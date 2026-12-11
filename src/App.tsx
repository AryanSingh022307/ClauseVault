import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  ChatMessage,
  ChatResponse,
  CorpusStats,
  DocumentSummary,
  WorkspaceActivity,
} from './types';
import { SidebarNav, type NavView } from './components/SidebarNav';
import { TopBar } from './components/TopBar';
import { DashboardView } from './components/DashboardView';
import { DocumentsView } from './components/DocumentsView';
import { ChatWorkspace } from './components/ChatWorkspace';
import { EvaluationPanel } from './components/EvaluationPanel';
import { SettingsView } from './components/SettingsView';
import { parseApiJson } from './utils/api';

const EMPTY_STATS: CorpusStats = {
  documentCount: 0,
  readyDocumentCount: 0,
  totalPages: 0,
  totalChunks: 0,
  totalTokens: 0,
  embeddingDimensions: null,
};

export default function App() {
  const [activeView, setActiveView] = useState<NavView>('dashboard');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [stats, setStats] = useState<CorpusStats>(EMPTY_STATS);
  const [selectedDocIds, setSelectedDocIds] = useState<string[]>([]);
  const [docSearchSeed, setDocSearchSeed] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [activities, setActivities] = useState<WorkspaceActivity[]>([]);

  const [isUploading, setIsUploading] = useState(false);
  const [isLoadingSamples, setIsLoadingSamples] = useState(false);
  const [isQuerying, setIsQuerying] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);

  const globalUploadRef = useRef<HTMLInputElement | null>(null);

  const recordActivity = useCallback(
    (type: WorkspaceActivity['type'], title: string, detail: string) => {
      setActivities((prev) => [
        {
          id: `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          type,
          title,
          detail,
          timestamp: new Date().toISOString(),
          read: false,
        },
        ...prev.slice(0, 29),
      ]);
    },
    []
  );

  const refreshDocuments = useCallback(async () => {
    try {
      const res = await fetch('/api/documents');
      if (!res.ok) return;
      const data = await parseApiJson<{ documents?: DocumentSummary[]; stats?: CorpusStats }>(
        res,
        'Failed to load documents'
      );
      setDocuments(data.documents ?? []);
      setStats(data.stats ?? EMPTY_STATS);
    } catch {
      // Initial poll failure handled silently
    }
  }, []);

  useEffect(() => {
    refreshDocuments();
  }, [refreshDocuments]);

  const handleUploadFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList);
    if (files.length === 0) return;

    const MAX_FILE_BYTES = 25 * 1024 * 1024;
    const MAX_BATCH_BYTES = 24 * 1024 * 1024;

    const invalidType = files.find(
      (f) =>
        f.type !== 'application/pdf' &&
        f.type !== 'application/x-pdf' &&
        !f.name.toLowerCase().endsWith('.pdf')
    );
    if (invalidType) {
      const errMsg = `Unsupported file type for "${invalidType.name}". Only PDF files are allowed.`;
      setUploadError(errMsg);
      setUploadSuccess(null);
      recordActivity('error', 'Upload Rejected', errMsg);
      return;
    }

    const oversized = files.find((f) => f.size > MAX_FILE_BYTES);
    if (oversized) {
      const errMsg = `"${oversized.name}" exceeds the 25 MB per-PDF upload limit.`;
      setUploadError(errMsg);
      setUploadSuccess(null);
      recordActivity('error', 'Upload Rejected', errMsg);
      return;
    }

    // Group into batches <= 24 MB so large multi-PDF uploads stay safely under Nginx 32 MB limit
    const batches: File[][] = [];
    let currentBatch: File[] = [];
    let currentBatchBytes = 0;

    for (const file of files) {
      if (
        currentBatch.length > 0 &&
        (currentBatchBytes + file.size > MAX_BATCH_BYTES || currentBatch.length >= 20)
      ) {
        batches.push(currentBatch);
        currentBatch = [];
        currentBatchBytes = 0;
      }
      currentBatch.push(file);
      currentBatchBytes += file.size;
    }
    if (currentBatch.length > 0) {
      batches.push(currentBatch);
    }

    setIsUploading(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const allUploaded: DocumentSummary[] = [];
      let latestDocuments: DocumentSummary[] = documents;
      let latestStats: CorpusStats = stats;

      for (const batch of batches) {
        const formData = new FormData();
        for (const file of batch) {
          formData.append('files', file);
        }

        const res = await fetch('/api/documents/upload', {
          method: 'POST',
          body: formData,
        });

        const data = await parseApiJson<{
          uploaded?: DocumentSummary[];
          documents?: DocumentSummary[];
          stats?: CorpusStats;
        }>(res, 'Failed to upload PDFs');

        if (Array.isArray(data.uploaded)) {
          allUploaded.push(...data.uploaded);
        }
        if (Array.isArray(data.documents)) {
          latestDocuments = data.documents;
        }
        if (data.stats) {
          latestStats = data.stats;
        }
      }

      const readyDocs = allUploaded.filter((d) => d.status === 'ready');
      const failedDocs = allUploaded.filter((d) => d.status === 'error');

      setDocuments(latestDocuments);
      setStats(latestStats);

      if (readyDocs.length > 0) {
        const msg = `Indexed ${readyDocs.length} PDF${readyDocs.length === 1 ? '' : 's'} into vector store.`;
        setUploadSuccess(msg);
        recordActivity(
          'upload',
          'PDF Upload Indexed',
          readyDocs
            .map((d) => `${d.filename} (${d.pageCount}p, ${d.chunkCount} chunks)`)
            .join(', ')
        );
      }
      if (failedDocs.length > 0) {
        const firstErr = failedDocs[0]?.errorMessage;
        const errMsg =
          firstErr || `${failedDocs.length} file${failedDocs.length === 1 ? '' : 's'} failed to index.`;
        setUploadError(errMsg);
        recordActivity('error', 'PDF Indexing Failed', errMsg);
      }
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'PDF upload failed';
      setUploadError(errMsg);
      recordActivity('error', 'Upload Failed', errMsg);
    } finally {
      setIsUploading(false);
    }
  };

  const handleLoadSamples = async () => {
    setIsLoadingSamples(true);
    setUploadError(null);
    setUploadSuccess(null);

    try {
      const res = await fetch('/api/documents/load-samples', { method: 'POST' });
      const data = await parseApiJson<{ documents?: DocumentSummary[]; stats?: CorpusStats }>(
        res,
        'Failed to load sample documents'
      );
      setDocuments(data.documents ?? []);
      setStats(data.stats ?? EMPTY_STATS);
      setUploadSuccess(
        'Sample Policy & Contract Pack (Nexus Cloud MSA & Meridian InfoSec Policy) is ready.'
      );
      recordActivity(
        'sample',
        'Sample Corpus Indexed',
        `${data.stats?.readyDocumentCount ?? 2} documents · ${data.stats?.totalChunks ?? 0} chunks ready`
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Failed to load sample documents';
      setUploadError(errMsg);
      recordActivity('error', 'Sample Load Failed', errMsg);
    } finally {
      setIsLoadingSamples(false);
    }
  };

  const handleDeleteDoc = async (docId: string) => {
    const target = documents.find((d) => d.id === docId);
    try {
      const res = await fetch(`/api/documents/${encodeURIComponent(docId)}`, {
        method: 'DELETE',
      });
      const data = await parseApiJson<{ documents?: DocumentSummary[]; stats?: CorpusStats }>(
        res,
        'Failed to remove document'
      );
      setDocuments(data.documents ?? []);
      setStats(data.stats ?? EMPTY_STATS);
      setSelectedDocIds((prev) => prev.filter((id) => id !== docId));
      if (target) {
        recordActivity('delete', 'Document Removed', target.filename);
      }
    } catch {
      // Ignore transient error
    }
  };

  const handleDeleteManyDocs = async (docIds: string[]) => {
    if (docIds.length === 0) return;
    for (const id of docIds) {
      await handleDeleteDoc(id);
    }
  };

  const handleClearAllDocs = async () => {
    try {
      const res = await fetch('/api/documents', { method: 'DELETE' });
      const data = await parseApiJson<{ stats?: CorpusStats }>(
        res,
        'Failed to clear documents'
      );
      setDocuments([]);
      setStats(data.stats ?? EMPTY_STATS);
      setSelectedDocIds([]);
      setUploadSuccess(null);
      setUploadError(null);
      recordActivity('delete', 'Vector Store Cleared', 'All indexed documents removed');
    } catch {
      // Ignore transient error
    }
  };

  const handleToggleDocSelection = (docId: string) => {
    setSelectedDocIds((prev) =>
      prev.includes(docId) ? prev.filter((id) => id !== docId) : [...prev, docId]
    );
  };

  const handleSendQuestion = async (question: string) => {
    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      content: question,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setIsQuerying(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          question,
          docIds: selectedDocIds.length > 0 ? selectedDocIds : undefined,
        }),
      });

      const chatData = await parseApiJson<ChatResponse>(res, 'Query failed');
      const assistantMsg: ChatMessage = {
        id: `asst-${Date.now()}`,
        role: 'assistant',
        content: chatData.answer,
        found: chatData.found,
        citations: chatData.citations,
        retrievedChunks: chatData.retrievedChunks,
        latencyMs: chatData.latencyMs,
        timestamp: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, assistantMsg]);
      recordActivity(
        'chat',
        chatData.found ? 'Grounded Answer Generated' : 'Insufficient Evidence Abstention',
        `${question.slice(0, 64)}${question.length > 64 ? '…' : ''}`
      );
    } catch (err) {
      const errMsg = err instanceof Error ? err.message : 'Unable to process question';
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        role: 'assistant',
        content: '',
        error: errMsg,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errorMsg]);
      recordActivity('error', 'Q&A Query Error', errMsg);
    } finally {
      setIsQuerying(false);
    }
  };

  const handleTriggerGlobalUpload = () => {
    setActiveView('documents');
    globalUploadRef.current?.click();
  };

  const handleSearchSelectDocument = (filename: string) => {
    setDocSearchSeed(filename);
    setActiveView('documents');
  };

  const handleSearchAskQuestion = (question: string) => {
    setActiveView('chat');
    handleSendQuestion(question);
  };

  return (
    <div className="min-h-screen flex bg-[#F8FAFC] text-[#101828]">
      {/* Global Hidden PDF Picker */}
      <input
        ref={globalUploadRef}
        type="file"
        accept="application/pdf,.pdf"
        multiple
        className="hidden"
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            handleUploadFiles(e.target.files);
            e.target.value = '';
          }
        }}
      />

      <SidebarNav
        activeView={activeView}
        stats={stats}
        selectedDocCount={selectedDocIds.length}
        collapsed={sidebarCollapsed}
        mobileOpen={mobileSidebarOpen}
        onToggleCollapse={() => setSidebarCollapsed((prev) => !prev)}
        onSelectView={(view) => {
          if (view !== 'documents') setDocSearchSeed('');
          setActiveView(view);
        }}
        onCloseMobile={() => setMobileSidebarOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopBar
          activeView={activeView}
          documents={documents}
          stats={stats}
          activities={activities}
          isUploading={isUploading}
          onOpenMobileMenu={() => setMobileSidebarOpen(true)}
          onNavigate={(view) => {
            if (view !== 'documents') setDocSearchSeed('');
            setActiveView(view);
          }}
          onTriggerUpload={handleTriggerGlobalUpload}
          onSearchSelectDocument={handleSearchSelectDocument}
          onSearchAskQuestion={handleSearchAskQuestion}
          onMarkAllRead={() =>
            setActivities((prev) => prev.map((a) => ({ ...a, read: true })))
          }
          onClearActivities={() => setActivities([])}
          onClearChat={() => setMessages([])}
        />

        {activeView === 'dashboard' && (
          <DashboardView
            documents={documents}
            stats={stats}
            activities={activities}
            isUploading={isUploading}
            isLoadingSamples={isLoadingSamples}
            onNavigate={setActiveView}
            onLoadSamples={handleLoadSamples}
            onTriggerUpload={handleTriggerGlobalUpload}
            onDeleteDoc={handleDeleteDoc}
          />
        )}

        {activeView === 'documents' && (
          <DocumentsView
            key={docSearchSeed || 'docs'}
            documents={documents}
            stats={stats}
            selectedDocIds={selectedDocIds}
            initialSearch={docSearchSeed}
            isUploading={isUploading}
            isLoadingSamples={isLoadingSamples}
            uploadError={uploadError}
            uploadSuccess={uploadSuccess}
            onDismissAlerts={() => {
              setUploadError(null);
              setUploadSuccess(null);
            }}
            onUploadFiles={handleUploadFiles}
            onLoadSamples={handleLoadSamples}
            onToggleDocSelection={handleToggleDocSelection}
            onSelectAllDocs={() => setSelectedDocIds([])}
            onSelectDocs={setSelectedDocIds}
            onDeleteDoc={handleDeleteDoc}
            onDeleteManyDocs={handleDeleteManyDocs}
            onClearAllDocs={handleClearAllDocs}
            onAskScopedDocs={() => setActiveView('chat')}
          />
        )}

        {activeView === 'chat' && (
          <ChatWorkspace
            messages={messages}
            documents={documents}
            stats={stats}
            selectedDocIds={selectedDocIds}
            isQuerying={isQuerying}
            isLoadingSamples={isLoadingSamples}
            onSendQuestion={handleSendQuestion}
            onClearChat={() => setMessages([])}
            onLoadSamples={handleLoadSamples}
            onGoToDocuments={() => setActiveView('documents')}
            onSelectAllDocs={() => setSelectedDocIds([])}
          />
        )}

        {activeView === 'evaluation' && (
          <EvaluationPanel
            stats={stats}
            onCorpusUpdated={(docs, newStats) => {
              setDocuments(docs);
              setStats(newStats);
            }}
            onRecordActivity={(type, title, detail) =>
              recordActivity(type, title, detail)
            }
          />
        )}

        {activeView === 'settings' && (
          <SettingsView
            stats={stats}
            messageCount={messages.length}
            isLoadingSamples={isLoadingSamples}
            onLoadSamples={handleLoadSamples}
            onClearAllDocs={handleClearAllDocs}
            onClearChat={() => setMessages([])}
          />
        )}
      </div>
    </div>
  );
}
