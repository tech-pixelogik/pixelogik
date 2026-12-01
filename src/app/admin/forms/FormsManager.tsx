"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Copy,
  Eye,
  FileSpreadsheet,
  Briefcase,
  Layers,
  Sparkles,
  Mail,
  Megaphone,
  CheckCircle2,
} from "lucide-react";
import { CustomFormSchema } from "@/lib/forms/customFormSchemas";
import CareersApplyModal from "@/components/careers/CareersApplyModal";
import { deleteForm, saveCustomForms } from "./actions";
import type { FormPlacement, FormPlacementKind } from "./formPlacements";

const PLACEMENT_ICONS: Record<FormPlacementKind, React.ElementType> = {
  role: Briefcase,
  specialty: Sparkles,
  contact: Mail,
  cta: Megaphone,
};

/* ─────────────────────────────────────────────────────────────
    DESIGN TOKENS & STYLES (MATCHING PIXELOGIK ADMIN BLUEPRINT)
───────────────────────────────────────────────────────────── */
const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer disabled:opacity-50";
const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_GHOST_EDIT =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] bg-[#267298]/5 border border-[#267298]/20 rounded-lg hover:bg-[#267298]/10 transition-all active:scale-95 cursor-pointer shadow-xs";
const BTN_GHOST_DELETE =
  "inline-flex items-center justify-center h-8 w-8 text-zinc-400 hover:text-red-600 border border-transparent hover:border-red-100 hover:bg-red-50 rounded-lg transition-all active:scale-95 cursor-pointer";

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
    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 pb-6 border-b border-zinc-100">
      <div>
        <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">
          {eyebrow}
        </p>
        <h2 className="text-[15px] sm:text-lg font-semibold text-zinc-900">{title}</h2>
        {description && (
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1 max-w-2xl">{description}</p>
        )}
      </div>
      {action && <div className="shrink-0 mt-1">{action}</div>}
    </div>
  );
}

interface FormsManagerProps {
  initialForms: CustomFormSchema[];
  placements: FormPlacement[];
}

export default function FormsManager({ initialForms, placements }: FormsManagerProps) {
  const [forms, setForms] = useState<CustomFormSchema[]>(initialForms);
  const [previewForm, setPreviewForm] = useState<CustomFormSchema | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  // Every open role, page section and CTA that opens this form
  const getPlacementsForForm = (formId: string) =>
    placements.filter((p) => p.formId === formId);

  const handleDuplicate = (form: CustomFormSchema) => {
    const clonedId = `${form.id}-copy-${Date.now().toString().slice(-4)}`;
    const cloned: CustomFormSchema = {
      ...JSON.parse(JSON.stringify(form)),
      id: clonedId,
      formTitle: `${form.formTitle} (Copy)`,
      sheetName: `${form.sheetName} Copy`,
    };
    startTransition(async () => {
      const updated = [cloned, ...forms];
      setForms(updated);
      await saveCustomForms(updated);
    });
  };

  const handleDelete = (formId: string) => {
    startTransition(async () => {
      const res = await deleteForm(formId);
      if (res.success) {
        setForms((prev) => prev.filter((f) => f.id !== formId));
        setDeleteConfirmId(null);
      } else {
        alert("Failed to delete form: " + (res.error || "Unknown error"));
      }
    });
  };

  return (
    <div className="space-y-8 pb-16 font-dm-sans animate-in fade-in duration-300">
      {/* ── PAGE HEADER (MATCHING ADMIN DESIGN SYSTEM) ────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 mb-1">
            Content Management
          </p>
          <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">
            Forms CMS
          </h1>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Manage media and candidate application forms, customize questions, and connect directly to Google Sheets tabs.
          </p>
        </div>
      </div>

      {/* ── SECTION: FORMS LIST CARD ───────────────────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
        <SectionHeader
          eyebrow="APPLICATION FORMS & QUESTIONNAIRES"
          title="Application Forms & Questionnaires"
          description='Click "Edit" on any form to customize questions, field options, and connected Google Sheet tabs, or click "Create New Form" to build a new template.'
          action={
            <div className="flex items-center gap-2.5 shrink-0">
              <Link href="/admin/pages/careers" className={BTN_SECONDARY}>
                <Briefcase size={14} />
                <span>Open Roles</span>
              </Link>
              <Link href="/admin/forms/new" className={BTN_PRIMARY}>
                <Plus size={15} strokeWidth={2.5} />
                <span>Create New Form</span>
              </Link>
            </div>
          }
        />

        {/* Forms Table Container */}
        <div className="border border-zinc-100 rounded-xl overflow-x-auto shadow-xs">
          <table className="w-full min-w-[720px] text-left text-[13px] sm:text-xs border-collapse">
            <thead>
              <tr className="bg-zinc-50/50 border-b border-zinc-100">
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-14">
                  #
                </th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                  Form Details
                </th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 hidden md:table-cell w-52">
                  Google Sheet Tab
                </th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 hidden lg:table-cell">
                  Placements (Used On)
                </th>
                <th className="py-3.5 px-4 text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400 text-center w-56">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-50 bg-white">
              {forms.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-16 text-center text-zinc-400">
                    <div className="space-y-2">
                      <Layers size={32} className="mx-auto text-zinc-300" />
                      <p className="text-sm font-medium text-zinc-700">No custom forms found</p>
                      <p className="text-xs text-zinc-400">Click &quot;Create New Form&quot; above to create your first application form.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                forms.map((form, index) => {
                  const formPlacements = getPlacementsForForm(form.id);
                  const fieldCount = (form.sections || []).reduce(
                    (acc, s) => acc + (s.fields || []).length,
                    0
                  );

                  return (
                    <tr
                      key={form.id || index}
                      className="hover:bg-zinc-50/60 transition-colors group"
                    >
                      {/* Index Number */}
                      <td className="py-4 px-4 text-center font-mono font-medium text-zinc-400 text-[13px] sm:text-xs align-top">
                        {String(index + 1).padStart(2, "0")}
                      </td>

                      {/* Form Details */}
                      <td className="py-4 px-4 align-top">
                        <div className="space-y-1.5 min-w-0 max-w-md">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-zinc-900 text-[14px] sm:text-sm">
                              {form.formTitle || "Untitled Form"}
                            </span>
                            {form.badge && (
                              <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 text-[10px] font-semibold uppercase tracking-wider">
                                {form.badge}
                              </span>
                            )}
                          </div>

                          {form.subtitle && (
                            <p className="text-xs text-zinc-500 line-clamp-1">
                              {form.subtitle}
                            </p>
                          )}

                          <div className="flex items-center gap-2 text-[11px] text-zinc-400 font-mono">
                            <span>ID: {form.id}</span>
                            <span>•</span>
                            <span>{(form.sections || []).length} sections</span>
                            <span>•</span>
                            <span>{fieldCount} questions</span>
                          </div>

                          {/* Mobile-only sheet and placement summaries */}
                          <div className="md:hidden pt-1.5 space-y-1 text-xs">
                            <div className="flex items-center gap-1.5 text-zinc-600">
                              <FileSpreadsheet size={13} className="text-emerald-600 shrink-0" />
                              <span className="font-mono text-[11px] bg-zinc-100 px-1.5 py-0.5 rounded">
                                {form.sheetName}
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-1">
                              {formPlacements.map((p, i) => (
                                <Link
                                  key={`mob-${p.kind}-${i}`}
                                  href={p.href}
                                  className="text-[10px] font-medium text-[#267298] bg-[#267298]/8 px-1.5 py-0.5 rounded"
                                >
                                  {p.label}
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Google Sheet Tab */}
                      <td className="py-4 px-4 align-top hidden md:table-cell">
                        <div className="inline-flex items-center gap-1.5 text-xs text-zinc-700 bg-emerald-50/60 border border-emerald-100/80 px-2.5 py-1 rounded-lg">
                          <FileSpreadsheet size={13} className="text-emerald-600 shrink-0" />
                          <span className="font-mono font-medium text-emerald-950 text-[12px]">
                            {form.sheetName || "Sheet1"}
                          </span>
                        </div>
                      </td>

                      {/* Placements (Used On) */}
                      <td className="py-4 px-4 align-top hidden lg:table-cell">
                        <div className="flex flex-wrap items-center gap-1.5 max-w-sm">
                          {formPlacements.length === 0 ? (
                            <span className="text-[11px] text-zinc-400 italic">
                              Not assigned yet
                            </span>
                          ) : (
                            formPlacements.map((p, i) => {
                              const Icon = PLACEMENT_ICONS[p.kind];
                              return (
                                <Link
                                  key={`${p.kind}-${p.label}-${i}`}
                                  href={p.href}
                                  className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#267298]/8 text-[#267298] border border-[#267298]/15 text-[11px] font-medium hover:bg-[#267298]/15 transition-colors"
                                  title={`Configured on ${p.label}`}
                                >
                                  <Icon size={10} />
                                  <span className="truncate max-w-[140px]">{p.label}</span>
                                </Link>
                              );
                            })
                          )}
                        </div>
                      </td>

                      {/* Actions */}
                      <td className="py-4 px-4 text-center align-top">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => setPreviewForm(form)}
                            className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg hover:bg-zinc-100 transition-all cursor-pointer shadow-2xs"
                            title="Preview live candidate application modal"
                          >
                            <Eye size={12} />
                            <span className="hidden sm:inline">Preview</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDuplicate(form)}
                            disabled={isPending}
                            className="inline-flex items-center gap-1 h-8 px-2.5 text-xs font-medium text-zinc-600 border border-zinc-200 rounded-lg hover:bg-zinc-100 transition-all cursor-pointer disabled:opacity-50 shadow-2xs"
                            title="Duplicate this form template"
                          >
                            <Copy size={12} />
                            <span className="hidden sm:inline">Duplicate</span>
                          </button>

                          <div className="w-px h-4 bg-zinc-200 mx-0.5" />

                          <Link
                            href={`/admin/forms/${encodeURIComponent(form.id)}`}
                            className={BTN_GHOST_EDIT}
                            title="Edit form structure and questions on dedicated editor"
                          >
                            <Pencil size={12} />
                            <span>Edit</span>
                          </Link>

                          <button
                            type="button"
                            onClick={() => setDeleteConfirmId(form.id)}
                            disabled={isPending}
                            className={BTN_GHOST_DELETE}
                            title="Delete this form"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ── DELETE CONFIRMATION MODAL ─────────────────────────── */}
      {deleteConfirmId && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-md w-full p-6 space-y-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <Trash2 size={20} />
              </div>
              <div>
                <h3 className="text-base font-semibold text-zinc-900">Delete Custom Form?</h3>
                <p className="text-xs text-zinc-500 mt-0.5">
                  Any open roles, pages or CTAs configured with this form will safely fall back to the default application form.
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-3 pt-3 border-t border-zinc-100">
              <button
                type="button"
                onClick={() => setDeleteConfirmId(null)}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => handleDelete(deleteConfirmId)}
                className="inline-flex items-center gap-2 h-9 px-4 bg-red-600 text-white text-sm font-medium rounded-xl hover:bg-red-700 transition-all cursor-pointer"
              >
                Delete Form
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── LIVE PREVIEW MODAL ─────────────────────────────────── */}
      {previewForm && (
        <CareersApplyModal
          isOpen={true}
          onClose={() => setPreviewForm(null)}
          customSchema={previewForm}
        />
      )}
    </div>
  );
}
