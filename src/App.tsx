import React, { useEffect, useState } from 'react';
import { BarChart3, FileText, Menu, Plus, Trash2, X } from 'lucide-react';
import { ResearchBriefForm } from './components/ResearchBriefForm.tsx';
import { ReportWorkspace } from './components/ReportWorkspace.tsx';
import type { ChatMessage, MarketResearchReport, ResearchQuery } from './types/research.ts';

const STORAGE_REPORTS_KEY = 'mra_saved_reports_v1';
const STORAGE_CHATS_KEY = 'mra_saved_chats_v1';

const LOADING_MESSAGES = [
  'Gathering live market signals and competitor pricing...',
  'Modeling TAM, SAM, and SOM growth projections...',
  'Identifying underserved customer wedges and go-to-market steps...',
];

export default function App() {
  const [reports, setReports] = useState<MarketResearchReport[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_REPORTS_KEY);
      return raw ? (JSON.parse(raw) as MarketResearchReport[]) : [];
    } catch {
      return [];
    }
  });

  const [chatsByReportId, setChatsByReportId] = useState<Record<string, ChatMessage[]>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CHATS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, ChatMessage[]>) : {};
    } catch {
      return {};
    }
  });

  const [activeReportId, setActiveReportId] = useState<string | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_REPORTS_KEY);
      const parsed = raw ? (JSON.parse(raw) as MarketResearchReport[]) : [];
      return parsed.length > 0 ? parsed[0].id : null;
    } catch {
      return null;
    }
  });

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingStepIdx, setLoadingStepIdx] = useState(0);
  const [analysisError, setAnalysisError] = useState<string | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_REPORTS_KEY, JSON.stringify(reports));
    } catch {
      // Ignore quota errors on private browsing modes
    }
  }, [reports]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_CHATS_KEY, JSON.stringify(chatsByReportId));
    } catch {
      // Ignore quota errors
    }
  }, [chatsByReportId]);

  useEffect(() => {
    if (!isAnalyzing) return;
    setLoadingStepIdx(0);
    const interval = window.setInterval(() => {
      setLoadingStepIdx((prev) => (prev + 1) % LOADING_MESSAGES.length);
    }, 3500);
    return () => window.clearInterval(interval);
  }, [isAnalyzing]);

  const activeReport = reports.find((r) => r.id === activeReportId) ?? null;

  const handleRunAnalysis = async (query: ResearchQuery) => {
    setIsAnalyzing(true);
    setAnalysisError(null);

    try {
      const response = await fetch('/api/research/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(query),
      });
      const rawText = await response.text();
      let data: { report?: MarketResearchReport; error?: string } = {};
      try {
        data = rawText ? (JSON.parse(rawText) as typeof data) : {};
      } catch {
        if (response.status === 404) {
          throw new Error(
            'API endpoint not found (404). Make sure the /api routes are deployed and GEMINI_API_KEY is configured.'
          );
        }
        throw new Error(
          `Server returned an unexpected response (${response.status}): ${rawText.slice(0, 140)}`
        );
      }

      if (!response.ok || !data.report) {
        throw new Error(data.error || `Request failed with status ${response.status}.`);
      }

      const newReport = data.report;
      setReports((prev) => [newReport, ...prev]);
      setActiveReportId(newReport.id);
      setMobileNavOpen(false);
    } catch (err) {
      setAnalysisError(
        err instanceof Error ? err.message : 'An unexpected error occurred during analysis.'
      );
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleDeleteReport = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setReports((prev) => {
      const next = prev.filter((r) => r.id !== id);
      if (activeReportId === id) {
        setActiveReportId(next.length > 0 ? next[0].id : null);
      }
      return next;
    });
    setChatsByReportId((prev) => {
      const copy = { ...prev };
      delete copy[id];
      return copy;
    });
  };

  const handleUpdateChat = (reportId: string, messages: ChatMessage[]) => {
    setChatsByReportId((prev) => ({
      ...prev,
      [reportId]: messages,
    }));
  };

  return (
    <div className="min-h-screen flex bg-slate-50 text-slate-900">
      {/* Mobile Sidebar Backdrop */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      {/* Left Workspace Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 w-[264px] bg-white border-r border-slate-200 flex flex-col transition-transform duration-200 lg:static lg:translate-x-0 shrink-0 ${
          mobileNavOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="h-14 px-5 border-b border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setActiveReportId(null);
              setMobileNavOpen(false);
            }}
            className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0"
          >
            <BarChart3 className="w-5 h-5 text-blue-700 shrink-0" />
            <span className="text-sm font-bold tracking-tight text-slate-900 font-display">
              Market Research
            </span>
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(false)}
            aria-label="Close navigation"
            className="p-1.5 rounded-md text-slate-500 hover:bg-slate-100 lg:hidden"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => {
              setActiveReportId(null);
              setAnalysisError(null);
              setMobileNavOpen(false);
            }}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>New Research Brief</span>
          </button>
        </div>

        <div className="px-4 pb-2">
          <div className="text-xs font-semibold text-slate-500">Saved Reports</div>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 pb-4 space-y-1" aria-label="Saved research reports">
          {reports.length === 0 ? (
            <div className="px-2 py-4 text-xs text-slate-500 leading-relaxed">
              Your generated market analyses and opportunity audits will appear here.
            </div>
          ) : (
            reports.map((rep) => {
              const isSelected = rep.id === activeReportId;
              return (
                <div
                  key={rep.id}
                  onClick={() => {
                    setActiveReportId(rep.id);
                    setMobileNavOpen(false);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      setActiveReportId(rep.id);
                      setMobileNavOpen(false);
                    }
                  }}
                  className={`group flex items-start justify-between gap-2 px-3 py-2.5 rounded-lg cursor-pointer transition-colors ${
                    isSelected
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="min-w-0 flex items-start gap-2.5">
                    <FileText className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">{rep.reportTitle}</div>
                      <div className="text-[11px] text-slate-500 truncate mt-0.5">
                        {rep.query.geography} · {new Date(rep.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => handleDeleteReport(rep.id, e)}
                    aria-label={`Delete ${rep.reportTitle}`}
                    className="opacity-0 group-hover:opacity-100 p-1 rounded text-slate-400 hover:text-red-600 transition-opacity shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })
          )}
        </nav>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              aria-label="Open navigation"
              className="p-1.5 -ml-1.5 rounded-md text-slate-600 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="text-xs text-slate-500 truncate">
              <span>Market Research Assistant</span>
              <span className="mx-2 text-slate-300">/</span>
              <span className="font-medium text-slate-900">
                {activeReport ? activeReport.reportTitle : 'New Market Brief'}
              </span>
            </div>
          </div>

          <div className="shrink-0">
            {activeReport ? (
              <button
                type="button"
                onClick={() => {
                  setActiveReportId(null);
                  setAnalysisError(null);
                }}
                className="px-3.5 py-1.5 text-xs font-semibold text-slate-700 border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              >
                New Analysis
              </button>
            ) : (
              <span className="text-xs text-slate-500 whitespace-nowrap shrink-0">
                Opportunity Discovery Workspace
              </span>
            )}
          </div>
        </header>

        <main className="flex-1 overflow-y-auto">
          {activeReport ? (
            <ReportWorkspace
              report={activeReport}
              chatMessages={chatsByReportId[activeReport.id] ?? []}
              onChatMessagesChange={(msgs) => handleUpdateChat(activeReport.id, msgs)}
              onNewBrief={() => {
                setActiveReportId(null);
                setAnalysisError(null);
              }}
            />
          ) : (
            <ResearchBriefForm
              onSubmit={handleRunAnalysis}
              isLoading={isAnalyzing}
              loadingStepLabel={LOADING_MESSAGES[loadingStepIdx]}
              errorMessage={analysisError}
            />
          )}
        </main>
      </div>
    </div>
  );
}
