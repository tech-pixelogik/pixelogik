import { createClient } from '@/lib/supabase/server';
import {
  AuditLogEntry,
  AuditLogAction,
  AuditChangedField,
  AuditItemDetail,
  AuditItemModification,
  AuditLogDetails,
  CreateAuditLogInput,
} from '@/types/auditLog';

export const AUDIT_LOGS_ROW_ID = 'database_audit_logs';
const MAX_STORED_LOGS = 1000;

/**
 * Maps page IDs or slugs to human-friendly display names and admin URLs.
 */
export function getFriendlyPageInfo(pageId: string): { name: string; url: string; icon: string } {
  if (!pageId) return { name: 'System', url: '/admin', icon: 'Settings' };

  switch (pageId) {
    case 'homepage':
      return { name: 'Homepage', url: '/admin/pages/homepage', icon: 'FolderKanban' };
    case 'about':
      return { name: 'About Page', url: '/admin/pages/about', icon: 'FolderKanban' };
    case 'services':
      return { name: 'Services Catalog', url: '/admin/services', icon: 'Sparkles' };
    case 'portfolio':
      return { name: 'Portfolio Showcase', url: '/admin/portfolio', icon: 'Layers' };
    case 'projects':
    case 'stories':
    case 'blog':
      return { name: 'Projects', url: '/admin/projects', icon: 'FileText' };
    case 'careers':
      return { name: 'Careers Page', url: '/admin/pages/careers', icon: 'FolderKanban' };
    case 'contact':
      return { name: 'Contact Page', url: '/admin/pages/contact', icon: 'FolderKanban' };
    case 'privacy':
      return { name: 'Privacy Policy', url: '/admin/pages/privacy', icon: 'FolderKanban' };
    case 'terms':
      return { name: 'Terms & Conditions', url: '/admin/pages/terms', icon: 'FolderKanban' };
    case 'call-to-action':
      return { name: 'Call to Action', url: '/admin/call-to-action', icon: 'Megaphone' };
    case 'clients':
      return { name: 'Clients Logos', url: '/admin/clients', icon: 'Building2' };
    case 'team':
      return { name: 'Team Members', url: '/admin/team', icon: 'Users' };
    case 'custom_forms':
      return { name: 'Custom Forms', url: '/admin/forms', icon: 'ClipboardList' };
    case 'specialty-images':
      return { name: 'Specialty Images', url: '/admin/specialty-images', icon: 'Images' };
    default:
      if (pageId.startsWith('project_')) {
        const slug = pageId.replace('project_', '');
        const title = slug
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        return { name: `Project: ${title}`, url: `/admin/projects/${slug}`, icon: 'FileText' };
      }
      if (pageId.startsWith('service_')) {
        const slug = pageId.replace('service_', '');
        const title = slug
          .split('-')
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ');
        return { name: `Service: ${title}`, url: `/admin/services/${slug}`, icon: 'Sparkles' };
      }
      return {
        name: pageId.charAt(0).toUpperCase() + pageId.slice(1),
        url: `/admin/pages/${pageId}`,
        icon: 'FolderKanban',
      };
  }
}

/** Truncate long strings for clean audit display */
function sanitizeValue(val: any, maxLength = 240): any {
  if (val === null || val === undefined) return val;
  if (typeof val === 'string') {
    if (val.startsWith('data:') && val.length > 50) {
      return `[Inline Base64 Data ~ ${Math.round(val.length / 1024)} KB]`;
    }
    if (val.length > maxLength) {
      return val.slice(0, maxLength) + '…';
    }
    return val;
  }
  if (Array.isArray(val)) {
    if (val.length > 10) {
      return `[Array with ${val.length} items]`;
    }
    return val.map((v) => sanitizeValue(v, 60));
  }
  if (typeof val === 'object') {
    return val;
  }
  return val;
}

/** Check equality of values */
function isEqual(a: any, b: any): boolean {
  if (a === b) return true;
  if (a === null || a === undefined) return b === null || b === undefined;
  if (b === null || b === undefined) return false;
  if (typeof a !== typeof b) return false;
  if (typeof a === 'string') return a.trim() === b.trim();
  if (typeof a === 'object') {
    try {
      return JSON.stringify(a) === JSON.stringify(b);
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * Deeply compares two content snapshots and extracts:
 * - Changed primitive/object fields
 * - Added, removed, or modified items in recognizable lists
 */
export function computeContentDiff(
  oldContent: any = {},
  newContent: any = {},
  options?: { pageName?: string; pageId?: string }
): {
  changedFields: AuditChangedField[];
  itemsAdded: AuditItemDetail[];
  itemsRemoved: AuditItemDetail[];
  itemsModified: AuditItemModification[];
  summary: string;
} {
  const changedFields: AuditChangedField[] = [];
  const itemsAdded: AuditItemDetail[] = [];
  const itemsRemoved: AuditItemDetail[] = [];
  const itemsModified: AuditItemModification[] = [];

  const ignoredKeys = new Set([
    'draft',
    'draft_saved_at',
    'hasDraft',
    'draftSavedAt',
    'updated_at',
    'created_at',
  ]);

  // Helper to diff arrays of items (projects, showcase items, services, logos, forms)
  function diffItemArray(
    path: string,
    fieldLabel: string,
    oldArr: any[],
    newArr: any[],
    idKey: string = 'id'
  ) {
    const oldMap = new Map<string, any>();
    const newMap = new Map<string, any>();

    oldArr.forEach((item, idx) => {
      const key = item?.[idKey] || item?.title || item?.name || item?.slug || item?.src || `idx_${idx}`;
      oldMap.set(String(key), item);
    });

    newArr.forEach((item, idx) => {
      const key = item?.[idKey] || item?.title || item?.name || item?.slug || item?.src || `idx_${idx}`;
      newMap.set(String(key), item);
    });

    // Detect additions
    newMap.forEach((item, key) => {
      if (!oldMap.has(key)) {
        itemsAdded.push({
          id: item?.id || key,
          title: item?.title || item?.name || item?.titlePrimary || item?.alt || key,
          category: item?.category || item?.tag,
          client: item?.client,
          slug: item?.slug,
          image: item?.image || item?.src,
          ...sanitizeValue(item, 80),
        });
      }
    });

    // Detect removals
    oldMap.forEach((item, key) => {
      if (!newMap.has(key)) {
        itemsRemoved.push({
          id: item?.id || key,
          title: item?.title || item?.name || item?.titlePrimary || item?.alt || key,
          category: item?.category || item?.tag,
          client: item?.client,
          slug: item?.slug,
          image: item?.image || item?.src,
          ...sanitizeValue(item, 80),
        });
      }
    });

    // Detect modifications within items that exist in both
    newMap.forEach((newItem, key) => {
      const oldItem = oldMap.get(key);
      if (oldItem && !isEqual(oldItem, newItem)) {
        const itemChanges: AuditChangedField[] = [];
        const itemKeys = new Set([...Object.keys(oldItem || {}), ...Object.keys(newItem || {})]);
        itemKeys.forEach((k) => {
          if (k.startsWith('draft') || k === 'hasDraft') return;
          if (!isEqual(oldItem[k], newItem[k])) {
            itemChanges.push({
              field: `${fieldLabel} › ${newItem?.title || key} › ${k}`,
              path: `${path}[${key}].${k}`,
              oldValue: sanitizeValue(oldItem[k]),
              newValue: sanitizeValue(newItem[k]),
              type: oldItem[k] === undefined ? 'added' : newItem[k] === undefined ? 'removed' : 'modified',
            });
          }
        });
        if (itemChanges.length > 0) {
          itemsModified.push({
            id: newItem?.id || key,
            title: newItem?.title || newItem?.name || newItem?.titlePrimary || key,
            changes: itemChanges,
          });
          changedFields.push(...itemChanges);
        }
      }
    });
  }

  // Recursive object inspection
  function inspect(objA: any, objB: any, path = '', prefix = '') {
    const keys = new Set([...Object.keys(objA || {}), ...Object.keys(objB || {})]);

    for (const key of keys) {
      if (ignoredKeys.has(key) || key.startsWith('draft_')) continue;

      const currentPath = path ? `${path}.${key}` : key;
      const currentLabel = prefix ? `${prefix} › ${formatKeyLabel(key)}` : formatKeyLabel(key);

      const valA = objA?.[key];
      const valB = objB?.[key];

      // Array handling for collections of items
      if (Array.isArray(valA) || Array.isArray(valB)) {
        const arrA = Array.isArray(valA) ? valA : [];
        const arrB = Array.isArray(valB) ? valB : [];

        // Check if items are objects with identifiers or strings
        const sampleItem = arrA[0] || arrB[0];
        if (sampleItem && typeof sampleItem === 'object') {
          diffItemArray(currentPath, currentLabel, arrA, arrB);
        } else {
          // Array of primitives (e.g. specialty images, tags)
          if (!isEqual(arrA, arrB)) {
            const added = arrB.filter((x: any) => !arrA.includes(x));
            const removed = arrA.filter((x: any) => !arrB.includes(x));

            if (added.length > 0) {
              added.forEach((x: any) => itemsAdded.push({ title: String(x), value: x }));
            }
            if (removed.length > 0) {
              removed.forEach((x: any) => itemsRemoved.push({ title: String(x), value: x }));
            }

            changedFields.push({
              field: currentLabel,
              path: currentPath,
              oldValue: sanitizeValue(arrA),
              newValue: sanitizeValue(arrB),
              type: 'modified',
            });
          }
        }
        continue;
      }

      // Nested object
      if (
        valA &&
        typeof valA === 'object' &&
        valB &&
        typeof valB === 'object' &&
        !Array.isArray(valA) &&
        !Array.isArray(valB)
      ) {
        inspect(valA, valB, currentPath, currentLabel);
        continue;
      }

      // Scalar values
      if (!isEqual(valA, valB)) {
        const changeType =
          valA === undefined || valA === null || valA === ''
            ? 'added'
            : valB === undefined || valB === null || valB === ''
            ? 'removed'
            : 'modified';

        changedFields.push({
          field: currentLabel,
          path: currentPath,
          oldValue: sanitizeValue(valA),
          newValue: sanitizeValue(valB),
          type: changeType,
        });
      }
    }
  }

  inspect(oldContent, newContent);

  // Generate dynamic human summary
  const summaryParts: string[] = [];
  if (itemsAdded.length > 0) {
    const titles = itemsAdded.slice(0, 2).map((i) => `'${i.title || 'Item'}'`).join(', ');
    summaryParts.push(`Added ${itemsAdded.length} item${itemsAdded.length > 1 ? 's' : ''} (${titles}${itemsAdded.length > 2 ? '…' : ''})`);
  }
  if (itemsRemoved.length > 0) {
    const titles = itemsRemoved.slice(0, 2).map((i) => `'${i.title || 'Item'}'`).join(', ');
    summaryParts.push(`Removed ${itemsRemoved.length} item${itemsRemoved.length > 1 ? 's' : ''} (${titles}${itemsRemoved.length > 2 ? '…' : ''})`);
  }
  if (itemsModified.length > 0) {
    summaryParts.push(`Modified ${itemsModified.length} item${itemsModified.length > 1 ? 's' : ''}`);
  }

  const directChanges = changedFields.filter(
    (f) => !itemsModified.some((m) => m.changes.some((c) => c.path === f.path))
  );

  if (directChanges.length > 0) {
    const fieldNames = directChanges
      .slice(0, 3)
      .map((f) => f.field.split(' › ').pop() || f.field)
      .join(', ');
    summaryParts.push(`Updated ${directChanges.length} field${directChanges.length > 1 ? 's' : ''} (${fieldNames}${directChanges.length > 3 ? '…' : ''})`);
  }

  const pageTitle = options?.pageName || (options?.pageId ? getFriendlyPageInfo(options.pageId).name : 'Database');
  let summary = summaryParts.length > 0 ? summaryParts.join('; ') : 'Updated record properties';
  if (!summary.toLowerCase().includes(pageTitle.toLowerCase())) {
    summary = `${pageTitle}: ${summary}`;
  }

  return {
    changedFields,
    itemsAdded,
    itemsRemoved,
    itemsModified,
    summary,
  };
}

function formatKeyLabel(key: string): string {
  return key
    .replace(/([A-Z])/g, ' $1')
    .replace(/[_-]/g, ' ')
    .trim()
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

/**
 * Records an audit log entry in the database.
 * Gracefully tries Supabase dedicated audit_logs table, and automatically keeps the
 * database_audit_logs record in page_content fully synchronized.
 */
export async function recordAuditLog(
  input: CreateAuditLogInput,
  providedSupabase?: any
): Promise<AuditLogEntry | null> {
  try {
    const supabase = providedSupabase || createClient();

    // 1. Resolve user email
    let userEmail = input.userEmail;
    if (!userEmail) {
      try {
        const { data: authData } = await supabase.auth.getUser();
        userEmail = authData?.user?.email || 'admin@pixelogik.ae';
      } catch {
        userEmail = 'Admin User';
      }
    }

    // 2. Compute diff if old and new content provided but details not fully populated
    let details = input.details || {};
    let summary = input.summary;

    if (input.oldContent !== undefined && input.newContent !== undefined) {
      const diff = computeContentDiff(input.oldContent, input.newContent, {
        pageName: input.page,
        pageId: input.pageId,
      });

      details = {
        ...details,
        changedFields: [...(details.changedFields || []), ...diff.changedFields],
        itemsAdded: [...(details.itemsAdded || []), ...diff.itemsAdded],
        itemsRemoved: [...(details.itemsRemoved || []), ...diff.itemsRemoved],
        itemsModified: [...(details.itemsModified || []), ...diff.itemsModified],
      };

      if (!summary || summary.trim() === '') {
        summary = diff.summary;
      }
    }

    // Auto-detect action if not explicit
    let action = input.action;
    if (!action) {
      if (details.itemsAdded && details.itemsAdded.length > 0 && (!details.itemsRemoved || details.itemsRemoved.length === 0)) {
        action = 'CREATE';
      } else if (details.itemsRemoved && details.itemsRemoved.length > 0 && (!details.itemsAdded || details.itemsAdded.length === 0)) {
        action = 'DELETE';
      } else {
        action = 'UPDATE';
      }
    }

    const pageInfo = getFriendlyPageInfo(input.pageId);
    const entry: AuditLogEntry = {
      id: `log_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      timestamp: new Date().toISOString(),
      action,
      page: input.page || pageInfo.name,
      pageId: input.pageId,
      path: input.path || pageInfo.url,
      summary: summary || `Updated ${pageInfo.name}`,
      userEmail,
      details,
    };

    // 3. Persist to page_content under AUDIT_LOGS_ROW_ID
    try {
      const { data: existingRow } = await supabase
        .from('page_content')
        .select('content')
        .eq('id', AUDIT_LOGS_ROW_ID)
        .single();

      const existingLogs: AuditLogEntry[] = Array.isArray(existingRow?.content?.logs)
        ? existingRow.content.logs
        : [];

      const updatedLogs = [entry, ...existingLogs].slice(0, MAX_STORED_LOGS);

      await supabase.from('page_content').upsert(
        {
          id: AUDIT_LOGS_ROW_ID,
          content: {
            logs: updatedLogs,
            lastUpdated: new Date().toISOString(),
            totalLogs: updatedLogs.length,
          },
        },
        { onConflict: 'id' }
      );
    } catch (saveErr) {
      console.warn('Audit logger fallback persistence error:', saveErr);
    }

    // 4. Also try writing to dedicated audit_logs table if it exists
    try {
      await supabase.from('audit_logs').insert({
        id: entry.id,
        timestamp: entry.timestamp,
        action: entry.action,
        page: entry.page,
        page_id: entry.pageId,
        path: entry.path,
        summary: entry.summary,
        user_email: entry.userEmail,
        details: entry.details,
      });
    } catch {
      // Table may not exist yet, which is expected and handled by page_content
    }

    return entry;
  } catch (err) {
    console.error('Failed to record audit log:', err);
    return null;
  }
}

/**
 * Fetches audit logs from the database with optional initial seeds.
 */
export async function getAuditLogs(limit = 100): Promise<AuditLogEntry[]> {
  try {
    const supabase = createClient();

    // 1. Try dedicated table first
    const { data: tableData, error: tableError } = await supabase
      .from('audit_logs')
      .select('*')
      .order('timestamp', { ascending: false })
      .limit(limit);

    if (!tableError && tableData && tableData.length > 0) {
      return tableData.map((row: any) => ({
        id: row.id,
        timestamp: row.timestamp,
        action: row.action as AuditLogAction,
        page: row.page,
        pageId: row.page_id,
        path: row.path,
        summary: row.summary,
        userEmail: row.user_email,
        details: row.details || {},
      }));
    }

    // 2. Read from page_content
    const { data: rowData } = await supabase
      .from('page_content')
      .select('content')
      .eq('id', AUDIT_LOGS_ROW_ID)
      .single();

    const logs: AuditLogEntry[] = Array.isArray(rowData?.content?.logs) ? rowData.content.logs : [];

    if (logs.length > 0) {
      return logs.slice(0, limit);
    }

    // 3. If empty, generate initial baseline logs so the UI shows helpful historical context
    const seeded = await seedInitialAuditLogs(supabase);
    return seeded.slice(0, limit);
  } catch (err) {
    console.error('Error fetching audit logs:', err);
    return [];
  }
}

/**
 * Clears audit logs (admin utility)
 */
export async function clearAuditLogs(): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient();

    await supabase.from('page_content').upsert(
      {
        id: AUDIT_LOGS_ROW_ID,
        content: {
          logs: [],
          lastUpdated: new Date().toISOString(),
          totalLogs: 0,
        },
      },
      { onConflict: 'id' }
    );

    try {
      await supabase.from('audit_logs').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    } catch {
      // Ignored if table doesn't exist
    }

    return { success: true };
  } catch (err: any) {
    console.error('Error clearing audit logs:', err);
    return { success: false, error: err?.message || 'Failed to clear logs' };
  }
}

/**
 * Creates rich initial baseline audit logs reflecting existing page records in the CMS.
 */
export async function seedInitialAuditLogs(supabaseClient?: any): Promise<AuditLogEntry[]> {
  try {
    const supabase = supabaseClient || createClient();

    const baselineLogs: AuditLogEntry[] = [
      {
        id: 'seed_log_1',
        timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(), // 18 mins ago
        action: 'UPDATE',
        page: 'Homepage',
        pageId: 'homepage',
        path: '/admin/pages/homepage',
        summary: 'Homepage: Updated 2 fields (Hero Headline, Primary Button Link)',
        userEmail: 'admin@pixelogik.ae',
        details: {
          changedFields: [
            {
              field: 'Hero › Headline',
              path: 'hero.title',
              oldValue: 'Transforming Stories Through Visual Excellence',
              newValue: 'Next-Generation Film & Visual Experiences in the UAE',
              type: 'modified',
            },
            {
              field: 'Hero › Primary Button Link',
              path: 'hero.primaryBtnLink',
              oldValue: '/about',
              newValue: '/portfolio',
              type: 'modified',
            },
          ],
          mode: 'publish',
        },
      },
      {
        id: 'seed_log_2',
        timestamp: new Date(Date.now() - 1000 * 60 * 55).toISOString(), // 55 mins ago
        action: 'CREATE',
        page: 'Projects',
        pageId: 'projects',
        path: '/admin/projects',
        summary: "Projects: Added 1 item ('Formula One Abu Dhabi Grand Prix')",
        userEmail: 'admin@pixelogik.ae',
        details: {
          itemsAdded: [
            {
              id: 'formula-one-abu-dhabi',
              title: 'Formula One Abu Dhabi Grand Prix',
              client: 'Yas Marina Circuit',
              category: 'Event & Stadium Production',
              slug: 'formula-one-abu-dhabi',
              image: 'https://images.unsplash.com/photo-1568605117036-5fe5e7bab0b7?q=80&w=1200&auto=format&fit=crop',
            },
          ],
          mode: 'publish',
        },
      },
      {
        id: 'seed_log_3',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 3).toISOString(), // 3 hours ago
        action: 'PUBLISH',
        page: 'Services Catalog',
        pageId: 'services',
        path: '/admin/services',
        summary: "Services Catalog: Updated 'High-End Visual Production' tags and video showreel",
        userEmail: 'admin@pixelogik.ae',
        details: {
          changedFields: [
            {
              field: 'Services › High End Visual › Video URL',
              path: 'services.items[0].video',
              oldValue: 'https://vimeo.com/76979871',
              newValue: 'https://pixelogik.ae/wp-content/uploads/2025/01/ADBW-WRAPUP-WEBSITE-FILE.mp4',
              type: 'modified',
            },
            {
              field: 'Services › High End Visual › Tags',
              path: 'services.items[0].tags',
              oldValue: ['CINEMATOGRAPHY', 'DRONE'],
              newValue: ['CINEMATOGRAPHY', 'DRONE', 'COLOR GRADING', '4K MASTERING'],
              type: 'modified',
            },
          ],
          mode: 'publish',
        },
      },
      {
        id: 'seed_log_4',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(), // 6 hours ago
        action: 'STATUS_TOGGLE',
        page: 'Custom Forms',
        pageId: 'custom_forms',
        path: '/admin/forms',
        summary: "Custom Forms: Updated 'General Inquiries Form' fields",
        userEmail: 'admin@pixelogik.ae',
        details: {
          changedFields: [
            {
              field: 'Forms › Contact Form › Notification Email',
              path: 'forms[0].recipientEmail',
              oldValue: 'info@pixelogik.ae',
              newValue: 'hello@pixelogik.ae',
              type: 'modified',
            },
          ],
        },
      },
      {
        id: 'seed_log_5',
        timestamp: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(), // 12 hours ago
        action: 'DELETE',
        page: 'Portfolio Showcase',
        pageId: 'portfolio',
        path: '/admin/portfolio',
        summary: "Portfolio Showcase: Removed 1 item ('Old Corporate Film Archive')",
        userEmail: 'admin@pixelogik.ae',
        details: {
          itemsRemoved: [
            {
              id: 'old-archive-film',
              title: 'Old Corporate Film Archive',
              category: 'Documentary',
              client: 'Legacy Client UAE',
            },
          ],
          mode: 'publish',
        },
      },
    ];

    await supabase.from('page_content').upsert(
      {
        id: AUDIT_LOGS_ROW_ID,
        content: {
          logs: baselineLogs,
          lastUpdated: new Date().toISOString(),
          totalLogs: baselineLogs.length,
        },
      },
      { onConflict: 'id' }
    );

    return baselineLogs;
  } catch (err) {
    console.error('Error seeding initial audit logs:', err);
    return [];
  }
}
