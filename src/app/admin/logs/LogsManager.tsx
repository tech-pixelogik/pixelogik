"use client";

import AdminPagination from "@/components/admin/AdminPagination";
import React, { useState, useMemo, useTransition } from "react";
import Link from "next/link";
import {
  History,
  Search,
  RefreshCw,
  Download,
  Trash2,
  ExternalLink,
  ChevronDown,
  PlusCircle,
  Edit3,
  AlertCircle,
  CheckCircle2,
  FileEdit,
  ToggleLeft,
  Layers,
  Sparkles,
  FileText,
  FolderKanban,
  ClipboardList,
  Megaphone,
  Building2,
  Users,
  Images,
  ArrowRight,
  Check,
  X,
  Database,
  User,
  Clock,
} from "lucide-react";
import { AuditLogEntry, AuditLogAction } from "@/types/auditLog";
import { fetchAuditLogs, purgeAllAuditLogs, createManualAuditLog } from "./actions";
import { CustomSelect } from "@/components/ui/CustomSelect";

/* ─────────────────────────────────────────────────────────────
    DESIGN TOKENS & PRESETS (PIXELOGIK ADMIN BLUEPRINT)
───────────────────────────────────────────────────────────── */
export const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm disabled:opacity-50 cursor-pointer";
export const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
export const BTN_GHOST_EDIT =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
export const BTN_GHOST_DELETE =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

export function SectionHeader({
  eyebrow,
  title,
  description,
  action,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="flex items-start justify-between gap-4 pb-6 border-b border-zinc-100">
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">{eyebrow}</p>
        <h2 className="text-lg font-semibold text-zinc-900">{title}</h2>
        {description && <p className="text-sm text-zinc-500 mt-1 max-w-xl">{description}</p>}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

interface LogsManagerProps {
  initialLogs: AuditLogEntry[];
}

// Action styling configurations
const ACTION_CONFIG: Record<
  AuditLogAction,
  {
    label: string;
    bg: string;
    text: string;
    border: string;
    icon: React.ComponentType<{ size?: number | string; className?: string }>;
  }
> = {
  CREATE: {
    label: "Added",
    bg: "bg-emerald-50",
    text: "text-emerald-700",
    border: "border-emerald-200/60",
    icon: PlusCircle,
  },
  UPDATE: {
    label: "Updated",
    bg: "bg-[#267298]/10",
    text: "text-[#267298]",
    border: "border-[#267298]/20",
    icon: Edit3,
  },
  DELETE: {
    label: "Removed",
    bg: "bg-red-50",
    text: "text-red-700",
    border: "border-red-200/60",
    icon: Trash2,
  },
  STATUS_TOGGLE: {
    label: "Status Toggle",
    bg: "bg-purple-50",
    text: "text-purple-700",
    border: "border-purple-200/60",
    icon: ToggleLeft,
  },
  DRAFT_SAVE: {
    label: "Draft Saved",
    bg: "bg-amber-50",
    text: "text-amber-700",
    border: "border-amber-200/60",
    icon: FileEdit,
  },
  PUBLISH: {
    label: "Published",
    bg: "bg-[#267298]/10",
    text: "text-[#267298]",
    border: "border-[#267298]/20",
    icon: CheckCircle2,
  },
};

// Strip HTML tags/entities so pasted rich text never shows as raw markup
/** Removes the page/project name from the start of a summary, since the page chip already shows it. */
function summaryWithoutPage(summary: string, page: string): string {
  const text = cleanText(summary);
  const pageName = cleanText(page);
  const escaped = pageName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const stripped = text
    .replace(new RegExp(`^${escaped}\\s*:\\s*`, "i"), "")
    .replace(/^(Project|Service)\s+['"“][^'"”]*['"”]\s*:\s*/i, "")
    .trim();
  return stripped || text;
}

function cleanText(value: string | undefined | null): string {
  return String(value ?? "")
    .replace(/<[^>]*>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// The five site pages used by the page filter
const SITE_PAGES = [
  { value: "home", label: "Home" },
  { value: "about", label: "About" },
  { value: "services", label: "Services" },
  { value: "projects", label: "Projects" },
  { value: "careers", label: "Careers" },
  { value: "contact", label: "Contact" },
];

// Map any log's pageId to one of the five site pages (or null)
function getSitePage(pageId: string): string | null {
  const id = (pageId || "").toLowerCase();
  if (id === "homepage" || id === "home" || id === "call-to-action" || id === "clients" || id === "specialty-images") return "home";
  if (id === "about" || id === "team") return "about";
  if (id === "services" || id.startsWith("service_")) return "services";
  if (id === "projects" || id === "portfolio" || id === "stories" || id === "blog" || id.startsWith("project_")) return "projects";
  if (id === "careers") return "careers";
  if (id === "contact") return "contact";
  return null;
}

// Page icon mapper
function getPageIcon(pageId: string) {
  if (pageId.startsWith("project_") || pageId === "projects") return FileText;
  if (pageId.startsWith("service_") || pageId === "services") return Sparkles;
  if (pageId === "portfolio") return Layers;
  if (pageId === "custom_forms") return ClipboardList;
  if (pageId === "call-to-action") return Megaphone;
  if (pageId === "clients") return Building2;
  if (pageId === "team") return Users;
  if (pageId === "specialty-images") return Images;
  return FolderKanban;
}

const ACTION_OPTIONS = [
  { value: "all", label: "All Actions", icon: <History size={13} className="text-zinc-400" /> },
  { value: "CREATE", label: "Added / Created", icon: <PlusCircle size={13} className="text-emerald-600" /> },
  { value: "UPDATE", label: "Updated", icon: <Edit3 size={13} className="text-blue-600" /> },
  { value: "DELETE", label: "Removed / Deleted", icon: <Trash2 size={13} className="text-red-500" /> },
  { value: "PUBLISH", label: "Published", icon: <CheckCircle2 size={13} className="text-[#267298]" /> },
  { value: "DRAFT_SAVE", label: "Draft Saved", icon: <FileEdit size={13} className="text-amber-600" /> },
  { value: "STATUS_TOGGLE", label: "Status Toggle", icon: <ToggleLeft size={13} className="text-purple-600" /> },
];

const DATE_RANGE_OPTIONS = [
  { value: "all", label: "All Time", icon: <Clock size={13} className="text-zinc-400" /> },
  { value: "today", label: "Today", icon: <Clock size={13} className="text-zinc-400" /> },
  { value: "7days", label: "Past 7 Days", icon: <Clock size={13} className="text-zinc-400" /> },
  { value: "30days", label: "Past 30 Days", icon: <Clock size={13} className="text-zinc-400" /> },
];

export default function LogsManager({ initialLogs }: LogsManagerProps) {
  const [logs, setLogs] = useState<AuditLogEntry[]>(initialLogs);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedPage, setSelectedPage] = useState("all");
  const [selectedAction, setSelectedAction] = useState("all");
  const [selectedDateRange, setSelectedDateRange] = useState("all");
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [isClearModalOpen, setIsClearModalOpen] = useState(false);
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(15);

  const showToast = (msg: string) => {
    setFeedbackMessage(msg);
    setTimeout(() => setFeedbackMessage(null), 3000);
  };

  // Refresh logs from server
  const handleRefresh = () => {
    startTransition(async () => {
      const refreshed = await fetchAuditLogs();
      setLogs(refreshed);
      showToast("Activity logs refreshed from database.");
    });
  };

  // Clear all logs
  const handleClearLogs = () => {
    startTransition(async () => {
      await purgeAllAuditLogs();
      setLogs([]);
      setIsClearModalOpen(false);
      setExpandedLogId(null);
      showToast("All activity logs have been cleared.");
    });
  };

  // Export logs to CSV
  const handleExportCsv = () => {
    const headers = ["Timestamp", "Action", "Page", "PageID", "Summary", "User", "Changed_Fields_Count"];
    const rows = filteredLogs.map((l) => [
      `"${l.timestamp}"`,
      `"${l.action}"`,
      `"${l.page.replace(/"/g, '""')}"`,
      `"${l.pageId}"`,
      `"${l.summary.replace(/"/g, '""')}"`,
      `"${l.userEmail || ""}"`,
      l.details?.changedFields?.length || 0,
    ]);

    const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `pixelogik_audit_logs_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast("Exported logs to CSV.");
  };

  // Export logs to JSON
  const handleExportJson = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(filteredLogs, null, 2));
    const downloadAnchor = document.createElement("a");
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `pixelogik_audit_logs_${new Date().toISOString().slice(0, 10)}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
    showToast("Exported logs to JSON.");
  };

  // Page options for CustomSelect: only the five site pages
  const pageOptions = useMemo(
    () => [
      { value: "all", label: "All Pages", icon: <Layers size={13} className="text-zinc-400" /> },
      ...SITE_PAGES.map((p) => {
        const PageIcon = getPageIcon(p.value);
        return { value: p.value, label: p.label, icon: <PageIcon size={13} className="text-zinc-400" /> };
      }),
    ],
    []
  );

  // Filtered logs
  const filteredLogs = useMemo(() => {
    return logs.filter((log) => {
      // Query filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const inSummary = log.summary.toLowerCase().includes(q);
        const inPage = log.page.toLowerCase().includes(q);
        const inUser = (log.userEmail || "").toLowerCase().includes(q);
        const inFields = (log.details?.changedFields || []).some(
          (f) =>
            f.field.toLowerCase().includes(q) ||
            String(f.oldValue || "").toLowerCase().includes(q) ||
            String(f.newValue || "").toLowerCase().includes(q)
        );
        const inItems =
          (log.details?.itemsAdded || []).some((i) => (i.title || i.name || "").toLowerCase().includes(q)) ||
          (log.details?.itemsRemoved || []).some((i) => (i.title || i.name || "").toLowerCase().includes(q)) ||
          (log.details?.itemsModified || []).some((i) => (i.title || i.name || "").toLowerCase().includes(q));

        if (!inSummary && !inPage && !inUser && !inFields && !inItems) return false;
      }

      // Page filter
      if (selectedPage !== "all") {
        if (getSitePage(log.pageId) !== selectedPage) return false;
      }

      // Action filter
      if (selectedAction !== "all") {
        if (log.action !== selectedAction) return false;
      }

      // Date range filter
      if (selectedDateRange !== "all") {
        const logTime = new Date(log.timestamp).getTime();
        const now = Date.now();
        if (selectedDateRange === "today") {
          const oneDayAgo = now - 24 * 60 * 60 * 1000;
          if (logTime < oneDayAgo) return false;
        } else if (selectedDateRange === "7days") {
          const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
          if (logTime < sevenDaysAgo) return false;
        } else if (selectedDateRange === "30days") {
          const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
          if (logTime < thirtyDaysAgo) return false;
        }
      }

      return true;
    });
  }, [logs, searchQuery, selectedPage, selectedAction, selectedDateRange]);

  // Paginated logs
  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedLogs = useMemo(() => {
    const start = (safePage - 1) * pageSize;
    return filteredLogs.slice(start, start + pageSize);
  }, [filteredLogs, safePage, pageSize]);

  // Helper for human relative time
  const formatRelativeTime = (isoString: string) => {
    const diff = Date.now() - new Date(isoString).getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(diff / (1000 * 60 * 60));
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (minutes < 1) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 30) return `${days}d ago`;
    return new Date(isoString).toLocaleDateString("en-US", { month: "short", day: "numeric" });
  };

  const formatExactTime = (isoString: string) => {
    try {
      return new Date(isoString).toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "numeric",
        minute: "2-digit",
        second: "2-digit",
        hour12: true,
      });
    } catch {
      return isoString;
    }
  };

  return (
    <div className="space-y-8 font-dm-sans animate-in fade-in duration-300">
      {/* ── PAGE HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">
            System Activity
          </p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">
            Activity Logs
          </h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Real-time audit trail of all database updates, creations, removals, and content modifications across pages.
          </p>
        </div>

        {/* Global Toolbar Actions */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            type="button"
            onClick={handleRefresh}
            disabled={isPending}
            title="Refresh logs from database"
            className={BTN_SECONDARY}
          >
            <RefreshCw size={14} className={isPending ? "animate-spin text-[#267298]" : "text-zinc-500"} />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredLogs.length === 0}
            title="Export filtered logs as CSV spreadsheet"
            className={BTN_SECONDARY}
          >
            <Download size={14} className="text-zinc-500" />
            <span>CSV</span>
          </button>

          <button
            type="button"
            onClick={handleExportJson}
            disabled={filteredLogs.length === 0}
            title="Export filtered logs as JSON"
            className={BTN_SECONDARY}
          >
            <Database size={14} className="text-zinc-500" />
            <span>JSON</span>
          </button>

          {logs.length > 0 && (
            <button
              type="button"
              onClick={() => setIsClearModalOpen(true)}
              title="Purge all audit logs"
              className={BTN_GHOST_DELETE}
            >
              <Trash2 size={14} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* ── STATUS TOAST / FEEDBACK ─────────────────────────── */}
      {feedbackMessage && (
        <div className="flex items-center gap-2 p-3.5 bg-emerald-50 border border-emerald-200 text-emerald-800 text-[13px] sm:text-xs font-semibold rounded-xl animate-in fade-in zoom-in-95">
          <Check size={16} className="text-emerald-600" />
          <span>{feedbackMessage}</span>
        </div>
      )}

      {/* ── MAIN SECTION CARD ───────────────────────────────── */}
      <div className="bg-white border border-zinc-100 shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-6 sm:p-8 space-y-6 rounded-2xl">
        <SectionHeader
          eyebrow="AUDIT TRAIL"
          title="Database Activity Records"
          description="A complete chronological log of administrative saves, publishes, and content changes across the CMS."
          action={
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-zinc-100 text-zinc-700 border border-zinc-200/60">
                {filteredLogs.length} {filteredLogs.length === 1 ? "event" : "events"}
              </span>
            </div>
          }
        />

        {/* Search & Filter Controls */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2">
          {/* Search Bar */}
          <div className="relative flex-1 max-w-md">
            <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-zinc-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Search logs by summary, page, field name, or user…"
              className="w-full pl-9 pr-4 py-2 bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] rounded-xl text-[13px] sm:text-xs text-zinc-800 focus:outline-none focus:ring-2 focus:ring-[#267298]/15 transition-all"
            />
          </div>

          {/* Filter Dropdowns */}
          <div className="flex items-center gap-2 flex-wrap">
            {/* Filter by Page */}
            <CustomSelect
              value={selectedPage}
              onChange={(val) => {
                setSelectedPage(val);
                setCurrentPage(1);
              }}
              options={pageOptions}
              placeholder="Filter page..."
              size="sm"
              variant="admin"
              className="w-full sm:w-auto min-w-[150px]"
              menuClassName="min-w-[200px]"
            />

            {/* Filter by Action */}
            <CustomSelect
              value={selectedAction}
              onChange={(val) => {
                setSelectedAction(val);
                setCurrentPage(1);
              }}
              options={ACTION_OPTIONS}
              placeholder="Filter action..."
              size="sm"
              variant="admin"
              className="w-full sm:w-auto min-w-[145px]"
              menuClassName="min-w-[185px]"
            />

            {/* Filter by Date Range */}
            <CustomSelect
              value={selectedDateRange}
              onChange={(val) => {
                setSelectedDateRange(val);
                setCurrentPage(1);
              }}
              options={DATE_RANGE_OPTIONS}
              placeholder="Date range..."
              size="sm"
              variant="admin"
              align="right"
              className="w-full sm:w-auto min-w-[130px]"
              menuClassName="min-w-[160px]"
            />
          </div>
        </div>

        {/* Filter Summary & Reset Pill */}
        {(searchQuery || selectedPage !== "all" || selectedAction !== "all" || selectedDateRange !== "all") && (
          <div className="flex items-center justify-between pt-1 text-xs text-zinc-500">
            <div className="flex items-center gap-2">
              <span className="font-medium text-zinc-700">Found {filteredLogs.length} matching logs</span>
              {searchQuery && (
                <span className="inline-flex items-center gap-1 bg-zinc-100 text-zinc-600 px-2 py-0.5 rounded-md text-[11px]">
                  Query: {searchQuery}
                </span>
              )}
            </div>
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setSelectedPage("all");
                setSelectedAction("all");
                setSelectedDateRange("all");
                setCurrentPage(1);
              }}
              className="text-[#267298] hover:underline font-medium cursor-pointer"
            >
              Reset all filters
            </button>
          </div>
        )}

        {/* Inner Table / Timeline Box */}
        <div className="rounded-xl border border-zinc-100 overflow-hidden">
          {/* Table Top Header */}
          <div className="px-5 py-3 bg-zinc-50/80 border-b border-zinc-100 flex items-center justify-between text-[11px] font-semibold text-zinc-400 uppercase tracking-wider">
            <span>ACTIVITY TIMELINE</span>
            <span>
              Showing {filteredLogs.length === 0 ? 0 : Math.min(filteredLogs.length, (safePage - 1) * pageSize + 1)}–
              {Math.min(filteredLogs.length, safePage * pageSize)} of {filteredLogs.length}
            </span>
          </div>

          {/* Empty State */}
          {filteredLogs.length === 0 ? (
            <div className="p-16 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
                <History size={26} />
              </div>
              <div className="max-w-sm mx-auto space-y-1">
                <h3 className="text-base font-semibold text-zinc-800">No activity logs found</h3>
                <p className="text-xs text-zinc-500">
                  {logs.length === 0
                    ? "No database update events have been recorded yet. Any update made in the admin will appear here automatically."
                    : "No events match the selected search or filter criteria."}
                </p>
              </div>
              {logs.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setSelectedPage("all");
                    setSelectedAction("all");
                    setSelectedDateRange("all");
                  }}
                  className="inline-flex items-center gap-2 h-8 px-4 text-xs font-medium text-[#267298] bg-[#267298]/10 rounded-xl hover:bg-[#267298]/15 transition-all cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <div className="divide-y divide-zinc-100">
              {paginatedLogs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                const actionCfg = ACTION_CONFIG[log.action] || ACTION_CONFIG.UPDATE;
                const ActionIcon = actionCfg.icon;
                const PageIcon = getPageIcon(log.pageId);

                const changedFields = log.details?.changedFields || [];
                const itemsAdded = log.details?.itemsAdded || [];
                const itemsRemoved = log.details?.itemsRemoved || [];

                const totalChangesCount = changedFields.length + itemsAdded.length + itemsRemoved.length;
                const changedFieldNames = Array.from(new Set(changedFields.map((f) => cleanText(f.field)).filter(Boolean)));

                return (
                  <div
                    key={log.id}
                    className={`transition-colors duration-150 ${isExpanded ? "bg-zinc-50/70" : "hover:bg-zinc-50/50"}`}
                  >
                    {/* Collapsed / Row Summary View */}
                    <div
                      onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3.5 cursor-pointer select-none"
                    >
                      {/* Left: Action badge, Page chip, & Summary */}
                      <div className="flex items-start sm:items-center gap-3.5 min-w-0 flex-1">
                        {/* Action Pill */}
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold shrink-0 border ${actionCfg.bg} ${actionCfg.text} ${actionCfg.border}`}
                        >
                          <ActionIcon size={13} />
                          {actionCfg.label}
                        </span>

                        {/* Page Link / Chip */}
                        <div className="flex items-center gap-1.5 shrink-0">
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-zinc-100/90 text-zinc-700 text-xs font-medium border border-zinc-200/50">
                            <PageIcon size={13} className="text-[#267298]" />
                            <span className="max-w-[140px] truncate">{cleanText(log.page)}</span>
                          </span>
                        </div>

                        {/* Summary Headline */}
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium text-zinc-900 leading-snug truncate">
                            {summaryWithoutPage(log.summary, log.page)}
                          </p>
                        </div>
                      </div>

                      {/* Right: Metadata (User, Time, Changes count, Caret) */}
                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-center text-xs text-zinc-400">
                        {/* Changes Count Chip */}
                        {totalChangesCount > 0 && (
                          <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 font-mono text-[11px]">
                            {totalChangesCount} {totalChangesCount === 1 ? "change" : "changes"}
                          </span>
                        )}

                        {/* Admin User */}
                        {log.userEmail && (
                          <span
                            title={log.userEmail}
                            className="hidden md:inline-flex items-center gap-1 text-zinc-500 max-w-[160px] truncate"
                          >
                            <User size={12} className="text-zinc-400" />
                            <span className="truncate">{log.userEmail.split("@")[0]}</span>
                          </span>
                        )}

                        {/* Time */}
                        <span
                          title={formatExactTime(log.timestamp)}
                          className="inline-flex items-center gap-1 text-zinc-500 whitespace-nowrap"
                        >
                          <Clock size={12} className="text-zinc-400" />
                          {formatRelativeTime(log.timestamp)}
                        </span>

                        {/* Expand Chevron */}
                        <div
                          className={`w-7 h-7 rounded-lg border border-zinc-200 bg-white flex items-center justify-center text-zinc-500 transition-transform ${
                            isExpanded ? "rotate-180 bg-zinc-100" : ""
                          }`}
                        >
                          <ChevronDown size={14} />
                        </div>
                      </div>
                    </div>

                    {/* Expanded Details Panel (simple) */}
                    {isExpanded && (
                      <div className="px-4 sm:px-6 pb-5 pt-3 border-t border-zinc-200/50 bg-white/60 animate-in fade-in duration-200">
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="text-[13px] text-zinc-600 space-y-1">
                            <p>
                              <span className="text-zinc-400">Page edited: </span>
                              <span className="font-medium text-zinc-900">{cleanText(log.page)}</span>
                            </p>
                            <p>
                              <span className="text-zinc-400">By: </span>
                              <span className="font-medium text-zinc-900">{log.userEmail || "System Admin"}</span>
                              <span className="text-zinc-400"> · {formatExactTime(log.timestamp)}</span>
                            </p>
                            {changedFieldNames.length > 0 && (
                              <p>
                                <span className="text-zinc-400">Changed: </span>
                                <span className="font-medium text-zinc-900">{changedFieldNames.join(", ")}</span>
                              </p>
                            )}
                          </div>

                          {log.path && (
                            <Link
                              href={log.path}
                              className="inline-flex items-center gap-1.5 h-8 px-3.5 rounded-lg text-xs font-medium text-[#267298] bg-[#267298]/10 hover:bg-[#267298]/15 border border-[#267298]/20 transition-all cursor-pointer"
                            >
                              <span>Open in Editor</span>
                              <ExternalLink size={13} />
                            </Link>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Pagination Controls */}
          <AdminPagination currentPage={safePage} totalPages={totalPages} onPageChange={setCurrentPage} />
        </div>
      </div>

      {/* ── CLEAR ALL LOGS CONFIRMATION MODAL ─────────────────── */}
      {isClearModalOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-md w-full p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 text-red-600 flex items-center justify-center shrink-0">
                <AlertCircle size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Clear all activity logs?</h3>
                <p className="text-xs text-zinc-500">This action will purge all historical activity logs.</p>
              </div>
            </div>
            <p className="text-xs text-zinc-600 leading-relaxed">
              This will permanently delete all {logs.length} logged database events from Supabase. This operation cannot be reversed.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setIsClearModalOpen(false)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleClearLogs}
                disabled={isPending}
                className="inline-flex items-center gap-1.5 h-9 px-4 bg-red-600 hover:bg-red-700 text-white text-sm font-medium rounded-xl transition-all active:scale-95 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {isPending ? "Clearing…" : "Yes, Clear All Logs"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
