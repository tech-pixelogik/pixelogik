import { recordAuditLog, getFriendlyPageInfo } from '@/lib/cms/auditLogger'

export type SaveMode = 'draft' | 'publish'

/** Remove draft bookkeeping so only the live (published) fields remain. */
export function stripDraft<T = any>(content: any): T {
  if (!content || typeof content !== 'object') return (content || {}) as T
  const { draft, draft_saved_at, hasDraft, draftSavedAt, ...live } = content
  return live as T
}

/**
 * Content the admin editor should load: the unpublished draft if one exists,
 * otherwise the live content. Public pages never call this.
 */
export function resolveDraft(content: any): any {
  if (content && typeof content === 'object' && content.draft) {
    return { ...content.draft, hasDraft: true, draftSavedAt: content.draft_saved_at }
  }
  return content
}

/**
 * Draft: keep the live fields untouched and stash the edits under `draft`.
 * Publish: write the edits as the live content (which also discards the draft).
 */
export async function persistPageContent(
  supabase: any,
  id: string,
  content: any,
  mode: SaveMode,
  live: any
): Promise<{ error: { message: string } | null; draftSavedAt?: string }> {
  if (mode === 'draft') {
    const draftSavedAt = new Date().toISOString()
    const base = live && Object.keys(live).length > 0 ? stripDraft(live) : { is_active: true }
    const { error } = await supabase
      .from('page_content')
      .upsert(
        { id, content: { ...base, draft: stripDraft(content), draft_saved_at: draftSavedAt } },
        { onConflict: 'id' }
      )
    if (!error) {
      recordAuditLog(
        {
          pageId: id,
          page: getFriendlyPageInfo(id).name,
          action: 'DRAFT_SAVE',
          summary: `${getFriendlyPageInfo(id).name}: Saved unpublished draft`,
          oldContent: live?.draft || live,
          newContent: content,
          details: { mode: 'draft' },
        },
        supabase
      ).catch((e) => console.warn('Audit logging failed in persistPageContent (draft):', e));
    }
    return { error, draftSavedAt }
  }
  // Publishing the whole page must not wipe unpublished section/list drafts (draft_<name>)
  const keep: Record<string, any> = {}
  for (const [k, v] of Object.entries(live || {})) {
    if (k.startsWith('draft_') && k !== 'draft_saved_at') keep[k] = v
  }
  const { error } = await supabase
    .from('page_content')
    .upsert({ id, content: { ...stripDraft(content), ...keep } }, { onConflict: 'id' })
  if (!error) {
    recordAuditLog(
      {
        pageId: id,
        page: getFriendlyPageInfo(id).name,
        action: 'PUBLISH',
        summary: `${getFriendlyPageInfo(id).name}: Published live changes`,
        oldContent: live,
        newContent: content,
        details: { mode: 'publish' },
      },
      supabase
    ).catch((e) => console.warn('Audit logging failed in persistPageContent (publish):', e));
  }
  return { error }
}

/**
 * Section / list drafts live beside the page's own fields as `draft_<name>`
 * (+ `draft_<name>_saved_at`), so they never collide with a page-level draft.
 * Draft: only those two keys change. Publish: write `updatedContent` and drop them.
 */
export async function persistSectionDraft(
  supabase: any,
  id: string,
  name: string,
  draftValue: any,
  mode: SaveMode,
  live: any,
  updatedContent: any
): Promise<{ error: { message: string } | null; draftSavedAt?: string }> {
  const key = `draft_${name}`
  const savedKey = `${key}_saved_at`
  if (mode === 'draft') {
    const draftSavedAt = new Date().toISOString()
    const base = live && Object.keys(live).length > 0 ? live : { is_active: true }
    const { error } = await supabase
      .from('page_content')
      .upsert({ id, content: { ...base, [key]: draftValue, [savedKey]: draftSavedAt } }, { onConflict: 'id' })
    if (!error) {
      const sectionLabel = name.charAt(0).toUpperCase() + name.slice(1);
      recordAuditLog(
        {
          pageId: name,
          page: `${getFriendlyPageInfo(id).name} › ${sectionLabel}`,
          action: 'DRAFT_SAVE',
          summary: `${sectionLabel}: Saved section draft`,
          oldContent: live?.[key] || live?.[name],
          newContent: draftValue,
          details: { mode: 'draft' },
        },
        supabase
      ).catch((e) => console.warn('Audit logging failed in persistSectionDraft (draft):', e));
    }
    return { error, draftSavedAt }
  }
  const { [key]: _d, [savedKey]: _s, ...published } = updatedContent || {}
  const { error } = await supabase
    .from('page_content')
    .upsert({ id, content: published }, { onConflict: 'id' })
  if (!error) {
    const sectionLabel = name.charAt(0).toUpperCase() + name.slice(1);
    recordAuditLog(
      {
        pageId: name,
        page: `${getFriendlyPageInfo(id).name} › ${sectionLabel}`,
        action: 'PUBLISH',
        summary: `${sectionLabel}: Published section updates`,
        oldContent: live?.[name] || live,
        newContent: updatedContent?.[name] || updatedContent,
        details: { mode: 'publish' },
      },
      supabase
    ).catch((e) => console.warn('Audit logging failed in persistSectionDraft (publish):', e));
  }
  return { error }
}

/** Unpublished draft for a section/list, if any, from a row's full content. */
export function sectionDraft(content: any, name: string): { value: any; savedAt?: string } | null {
  const value = content?.[`draft_${name}`]
  return value ? { value, savedAt: content?.[`draft_${name}_saved_at`] } : null
}
