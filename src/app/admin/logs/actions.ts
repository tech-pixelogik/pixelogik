'use server';

import { getAuditLogs, clearAuditLogs, recordAuditLog, getFriendlyPageInfo } from '@/lib/cms/auditLogger';
import { AuditLogEntry, AuditLogFilter, AuditLogAction } from '@/types/auditLog';
import { revalidatePath } from 'next/cache';

export async function fetchAuditLogs(filter?: AuditLogFilter): Promise<AuditLogEntry[]> {
  const allLogs = await getAuditLogs(500);

  if (!filter) return allLogs;

  const { query, pageId, action, dateRange } = filter;

  return allLogs.filter((log) => {
    // 1. Text Search Query
    if (query && query.trim()) {
      const q = query.toLowerCase().trim();
      const inSummary = log.summary.toLowerCase().includes(q);
      const inPage = log.page.toLowerCase().includes(q);
      const inUser = (log.userEmail || '').toLowerCase().includes(q);
      const inFields = (log.details?.changedFields || []).some((f) =>
        f.field.toLowerCase().includes(q) ||
        String(f.oldValue || '').toLowerCase().includes(q) ||
        String(f.newValue || '').toLowerCase().includes(q)
      );
      const inItems =
        (log.details?.itemsAdded || []).some((i) => (i.title || i.name || '').toLowerCase().includes(q)) ||
        (log.details?.itemsRemoved || []).some((i) => (i.title || i.name || '').toLowerCase().includes(q)) ||
        (log.details?.itemsModified || []).some((i) => (i.title || i.name || '').toLowerCase().includes(q));

      if (!inSummary && !inPage && !inUser && !inFields && !inItems) {
        return false;
      }
    }

    // 2. Page Filter
    if (pageId && pageId !== 'all') {
      if (log.pageId !== pageId && !log.page.toLowerCase().includes(pageId.toLowerCase())) {
        return false;
      }
    }

    // 3. Action Filter
    if (action && action !== 'all') {
      if (log.action !== action) {
        return false;
      }
    }

    // 4. Date Range Filter
    if (dateRange && dateRange !== 'all') {
      const logTime = new Date(log.timestamp).getTime();
      const now = Date.now();
      if (dateRange === 'today') {
        const oneDayAgo = now - 24 * 60 * 60 * 1000;
        if (logTime < oneDayAgo) return false;
      } else if (dateRange === '7days') {
        const sevenDaysAgo = now - 7 * 24 * 60 * 60 * 1000;
        if (logTime < sevenDaysAgo) return false;
      } else if (dateRange === '30days') {
        const thirtyDaysAgo = now - 30 * 24 * 60 * 60 * 1000;
        if (logTime < thirtyDaysAgo) return false;
      }
    }

    return true;
  });
}

export async function purgeAllAuditLogs() {
  const result = await clearAuditLogs();
  revalidatePath('/admin/logs');
  return result;
}

export async function createManualAuditLog(
  pageId: string,
  action: AuditLogAction,
  summary: string,
  details?: any
) {
  const pageInfo = getFriendlyPageInfo(pageId);
  const entry = await recordAuditLog({
    page: pageInfo.name,
    pageId,
    path: pageInfo.url,
    action,
    summary,
    details: details || {
      changedFields: [
        {
          field: 'Manual Audit Test Field',
          path: 'system.test',
          oldValue: 'Initial Value',
          newValue: 'Updated Value',
          type: 'modified',
        },
      ],
      mode: 'publish',
    },
  });

  revalidatePath('/admin/logs');
  return { success: !!entry, entry };
}
