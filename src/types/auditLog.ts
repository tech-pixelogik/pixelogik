export type AuditLogAction =
  | 'CREATE'
  | 'UPDATE'
  | 'DELETE'
  | 'STATUS_TOGGLE'
  | 'DRAFT_SAVE'
  | 'PUBLISH';

export interface AuditChangedField {
  field: string;
  path: string;
  oldValue: any;
  newValue: any;
  type: 'added' | 'modified' | 'removed';
}

export interface AuditItemDetail {
  id?: string;
  title?: string;
  name?: string;
  client?: string;
  category?: string;
  slug?: string;
  image?: string;
  [key: string]: any;
}

export interface AuditItemModification {
  id?: string;
  title?: string;
  name?: string;
  changes: AuditChangedField[];
}

export interface AuditLogDetails {
  changedFields?: AuditChangedField[];
  itemsAdded?: AuditItemDetail[];
  itemsRemoved?: AuditItemDetail[];
  itemsModified?: AuditItemModification[];
  mode?: 'draft' | 'publish';
  previousState?: any;
  newState?: any;
  metadata?: Record<string, any>;
}

export interface AuditLogEntry {
  id: string;
  timestamp: string; // ISO string
  action: AuditLogAction;
  page: string; // User-facing name, e.g. "Homepage", "Services", "Portfolio"
  pageId: string; // Internal id, e.g. "homepage", "services", "custom_forms"
  path?: string; // Direct edit URL, e.g. "/admin/pages/homepage"
  summary: string; // Human readable change summary
  userEmail?: string;
  details: AuditLogDetails;
}

export interface CreateAuditLogInput {
  action: AuditLogAction;
  page: string;
  pageId: string;
  path?: string;
  summary: string;
  userEmail?: string;
  details?: AuditLogDetails;
  oldContent?: any;
  newContent?: any;
}

export interface AuditLogFilter {
  query?: string;
  pageId?: string;
  action?: string;
  dateRange?: string; // 'all' | 'today' | '7days' | '30days'
}
