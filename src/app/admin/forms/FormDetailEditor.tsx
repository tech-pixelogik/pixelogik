"use client";

import React, { useState, useRef, useTransition, useEffect } from "react";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ChevronDown,
  ChevronUp,
  ChevronsDown,
  ChevronsUp,
  Save,
  Check,
  Plus,
  Pencil,
  Trash2,
  X,
  Eye,
  Loader2,
  MoveUp,
  MoveDown,
  Briefcase,
  ExternalLink,
  FileSpreadsheet,
  AlertCircle,
  Type,
  AlignLeft,
  Mail,
  Phone,
  Link as LinkIcon,
  Calendar,
  CircleDot,
  CheckSquare,
  ListOrdered,
  Sparkles,
  Megaphone,
} from "lucide-react";
import {
  CustomFormSchema,
  CustomFormSection,
  CustomFormField,
} from "@/lib/forms/customFormSchemas";
import { CustomSelect } from "@/components/ui/CustomSelect";
import CareersApplyModal from "@/components/careers/CareersApplyModal";
import { saveSingleForm } from "./actions";
import type { FormPlacement, FormPlacementKind } from "./formPlacements";

const PLACEMENT_ICONS: Record<FormPlacementKind, React.ElementType> = {
  role: Briefcase,
  specialty: Sparkles,
  contact: Mail,
  cta: Megaphone,
};

/* ─────────────────────────────────────────────────────────────
    DESIGN SYSTEM TOKENS (PIXELOGIK ADMIN BLUEPRINT)
───────────────────────────────────────────────────────────── */
const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer";
const BTN_PRIMARY_SUCCESS =
  "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 cursor-pointer";
const BTN_GHOST_EDIT =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-[#267298] border border-[#267298]/20 rounded-lg hover:bg-[#267298]/5 transition-all active:scale-95 cursor-pointer";
const BTN_GHOST_DELETE =
  "inline-flex items-center gap-1.5 h-8 px-3 text-[13px] sm:text-xs font-medium text-red-600 border border-red-100 rounded-lg hover:bg-red-50 transition-all active:scale-95 cursor-pointer";

const FIELD_TYPE_OPTIONS = [
  { label: "Short Text", value: "text", icon: <Type size={14} /> },
  { label: "Long Paragraph", value: "paragraph", icon: <AlignLeft size={14} /> },
  { label: "Email Address", value: "email", icon: <Mail size={14} /> },
  { label: "Phone Number", value: "tel", icon: <Phone size={14} /> },
  { label: "Portfolio / URL Link", value: "url", icon: <LinkIcon size={14} /> },
  { label: "Date / Date of Birth", value: "date", icon: <Calendar size={14} /> },
  { label: "Single Choice (Radio)", value: "radio", icon: <CircleDot size={14} /> },
  { label: "Multiple Choice (Checkboxes)", value: "checkbox", icon: <CheckSquare size={14} /> },
  { label: "Dropdown Menu", value: "dropdown", icon: <ListOrdered size={14} /> },
];

/* ─────────────────────────────────────────────────────────────
    REUSABLE FORM UI COMPONENTS
───────────────────────────────────────────────────────────── */
function SectionHeader({
  eyebrow,
  title,
  description,
  action,
  border = true,
}: {
  eyebrow: string;
  title: string;
  description?: string;
  action?: React.ReactNode;
  border?: boolean;
}) {
  return (
    <div className={`flex items-start justify-between gap-4 ${border ? "pb-6 border-b border-zinc-100" : ""}`}>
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

function FieldGrid({
  children,
  cols = 2,
}: {
  children: React.ReactNode;
  cols?: 1 | 2 | 3 | 4;
}) {
  const colClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-3",
    4: "grid-cols-1 sm:grid-cols-2 xl:grid-cols-4",
  }[cols];
  return <div className={`grid ${colClass} gap-5`}>{children}</div>;
}

function AdminInputField({
  label,
  helperText,
  value,
  isCode = false,
  onChange,
  placeholder = "",
  disabled = false,
  required = false,
}: {
  label: string;
  helperText?: string;
  value: string;
  isCode?: boolean;
  onChange: (val: string) => void;
  placeholder?: string;
  disabled?: boolean;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2 min-h-[20px]">
        <label className="text-[15px] sm:text-sm font-medium text-zinc-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        {isCode && (
          <span className="px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-600 border border-zinc-200 text-[10px] font-mono font-medium">
            System Key
          </span>
        )}
      </div>
      <input
        type="text"
        value={value || ""}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className={`w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-xl px-3.5 h-11 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all ${
          isCode ? "font-mono text-[13px] sm:text-xs" : ""
        } ${disabled ? "opacity-60 cursor-not-allowed bg-zinc-100" : ""}`}
      />
      {helperText && (
        <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>
      )}
    </div>
  );
}

function AdminTextareaField({
  label,
  helperText,
  value,
  onChange,
  rows = 3,
  placeholder = "",
  required = false,
}: {
  label: string;
  helperText?: string;
  value: string;
  onChange: (val: string) => void;
  rows?: number;
  placeholder?: string;
  required?: boolean;
}) {
  return (
    <div className="space-y-1.5">
      <label className="block text-[15px] sm:text-sm font-medium text-zinc-700">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      <textarea
        value={value || ""}
        rows={rows}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-xl px-3.5 py-2.5 text-[15px] sm:text-sm text-zinc-900 leading-relaxed focus:outline-none transition-all resize-y"
      />
      {helperText && (
        <p className="text-[13px] sm:text-xs text-zinc-400 leading-normal">{helperText}</p>
      )}
    </div>
  );
}

/* ─────────────────────────────────────────────────────────────
    MAIN COMPONENT: FormDetailEditor
───────────────────────────────────────────────────────────── */
interface FormDetailEditorProps {
  initialForm: CustomFormSchema;
  placements?: FormPlacement[];
  isNew?: boolean;
}

export default function FormDetailEditor({
  initialForm,
  placements = [],
  isNew = false,
}: FormDetailEditorProps) {
  const router = useRouter();

  const normalizeForm = (raw: CustomFormSchema): CustomFormSchema => ({
    ...raw,
    formTitle: raw.formTitle || "",
    sheetName: raw.sheetName || "",
    subtitle: raw.subtitle || "",
    badge: raw.badge || "HIRING APPLICATION FORM",
    importantNotes: Array.isArray(raw.importantNotes) ? raw.importantNotes : [],
    sections: Array.isArray(raw.sections)
      ? raw.sections.map((s, idx) => ({
          title: s.title || `Section ${idx + 1}`,
          description: s.description || "",
          fields: Array.isArray(s.fields)
            ? s.fields.map((f) => ({
                ...f,
                sheetColumn: f.sheetColumn || f.label || "Field",
                options: Array.isArray(f.options) ? f.options : [],
              }))
            : [],
        }))
      : [],
    confirmation: {
      title: raw.confirmation?.title || "Thank you for applying to Pixelogik.",
      message:
        raw.confirmation?.message ||
        "We've received your application. Our recruitment team will review your portfolio and get in touch if your profile matches our requirements.",
      contactEmail: raw.confirmation?.contactEmail || "careers@pixelogik.ae",
    },
  });

  const [form, setForm] = useState<CustomFormSchema>(() => normalizeForm(initialForm));
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState<boolean>(false);
  const [previewOpen, setPreviewOpen] = useState<boolean>(false);

  const [isPending, startTransition] = useTransition();
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Section Collapse / Expand State
  const [collapsedSections, setCollapsedSections] = useState<Record<number, boolean>>({});
  const [prerequisitesCollapsed, setPrerequisitesCollapsed] = useState<boolean>(false);

  const toggleCollapseSection = (sIdx: number) => {
    setCollapsedSections((prev) => ({
      ...prev,
      [sIdx]: !prev[sIdx],
    }));
  };

  const allSectionsCollapsed =
    form.sections.length > 0 && form.sections.every((_, idx) => !!collapsedSections[idx]);

  const toggleCollapseAll = () => {
    if (allSectionsCollapsed) {
      setCollapsedSections({});
    } else {
      const next: Record<number, boolean> = {};
      form.sections.forEach((_, idx) => {
        next[idx] = true;
      });
      setCollapsedSections(next);
    }
  };

  // Question Modal State
  const [editingQuestionState, setEditingQuestionState] = useState<{
    isOpen: boolean;
    sectionIndex: number;
    fieldIndex: number;
    field: CustomFormField;
  }>({
    isOpen: false,
    sectionIndex: 0,
    fieldIndex: -1,
    field: {
      id: "",
      label: "",
      sheetColumn: "",
      type: "text",
      required: false,
    },
  });

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  // Every open role, page section and CTA that opens this form
  const formPlacements = placements.filter((p) => p.formId === form.id);

  const markDirty = () => {
    if (!hasUnsavedChanges) setHasUnsavedChanges(true);
  };

  useUnsavedGuard({ dirty: hasUnsavedChanges, isPending, onSave: () => handleSave() });

  const handleSave = () => {
    if (!form.formTitle.trim()) {
      setSaveError("Form Title is required.");
      return;
    }
    if (!form.sheetName.trim()) {
      setSaveError("Google Sheet Tab Name is required.");
      return;
    }

    setSaveError(null);
    startTransition(async () => {
      const res = await saveSingleForm(form);
      if (res.success) {
        setSaveSuccess(true);
        setHasUnsavedChanges(false);
        if (isNew) {
          router.replace(`/admin/forms/${form.id}`);
        }
        setTimeout(() => setSaveSuccess(false), 2500);
      } else {
        setSaveError(res.error || "Failed to save form. Please try again.");
      }
    });
  };

  // ── FORM FIELD UPDATES ──────────────────────────────────────
  const updateFormField = (key: keyof CustomFormSchema, val: any) => {
    markDirty();
    setForm((prev) => ({ ...prev, [key]: val }));
  };

  const updateConfirmationField = (key: string, val: string) => {
    markDirty();
    setForm((prev) => ({
      ...prev,
      confirmation: { ...prev.confirmation, [key]: val },
    }));
  };

  // ── PREREQUISITE NOTES ──────────────────────────────────────
  const handleAddNote = () => {
    markDirty();
    setForm((prev) => ({
      ...prev,
      importantNotes: [...(prev.importantNotes || []), "New requirement or hiring prerequisite..."],
    }));
  };

  const handleUpdateNote = (index: number, val: string) => {
    markDirty();
    const notes = [...(form.importantNotes || [])];
    notes[index] = val;
    setForm((prev) => ({ ...prev, importantNotes: notes }));
  };

  const handleRemoveNote = (index: number) => {
    markDirty();
    setForm((prev) => ({
      ...prev,
      importantNotes: (prev.importantNotes || []).filter((_, i) => i !== index),
    }));
  };

  const handleMoveNote = (index: number, direction: "up" | "down") => {
    const notes = [...(form.importantNotes || [])];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= notes.length) return;
    markDirty();
    const temp = notes[index];
    notes[index] = notes[targetIdx];
    notes[targetIdx] = temp;
    setForm((prev) => ({ ...prev, importantNotes: notes }));
  };

  // ── SECTIONS ────────────────────────────────────────────────
  const handleAddSection = () => {
    markDirty();
    const newSection: CustomFormSection = {
      title: `Section ${(form.sections || []).length + 1}`,
      description: "Section guidance description for candidate",
      fields: [],
    };
    setForm((prev) => ({
      ...prev,
      sections: [...(prev.sections || []), newSection],
    }));
  };

  const handleMoveSection = (index: number, direction: "up" | "down") => {
    const sections = [...form.sections];
    const targetIdx = direction === "up" ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= sections.length) return;
    markDirty();
    const temp = sections[index];
    sections[index] = sections[targetIdx];
    sections[targetIdx] = temp;
    setCollapsedSections((prev) => {
      const next = { ...prev };
      const tempCol = !!next[index];
      next[index] = !!next[targetIdx];
      next[targetIdx] = tempCol;
      return next;
    });
    setForm((prev) => ({ ...prev, sections }));
  };

  const handleRemoveSection = (secIndex: number) => {
    if (form.sections.length <= 1) {
      alert("A form must contain at least one section.");
      return;
    }
    if (
      form.sections[secIndex].fields.length > 0 &&
      !confirm(
        `Section "${form.sections[secIndex].title}" contains ${form.sections[secIndex].fields.length} questions. Are you sure you want to delete this section?`
      )
    ) {
      return;
    }
    markDirty();
    setCollapsedSections((prev) => {
      const next: Record<number, boolean> = {};
      Object.keys(prev).forEach((keyStr) => {
        const k = Number(keyStr);
        if (k < secIndex) {
          next[k] = prev[k];
        } else if (k > secIndex) {
          next[k - 1] = prev[k];
        }
      });
      return next;
    });
    setForm((prev) => ({
      ...prev,
      sections: prev.sections.filter((_, i) => i !== secIndex),
    }));
  };

  // ── QUESTIONS / FIELDS ──────────────────────────────────────
  const openAddQuestion = (secIndex: number) => {
    // Automatically ensure section is expanded so user sees newly added question
    setCollapsedSections((prev) => ({ ...prev, [secIndex]: false }));
    const fieldCount = form.sections.reduce((acc, s) => acc + (s.fields?.length || 0), 0);
    setEditingQuestionState({
      isOpen: true,
      sectionIndex: secIndex,
      fieldIndex: -1,
      field: {
        id: `field_${Date.now()}`,
        label: `${fieldCount + 1}. New Question`,
        sheetColumn: `Question ${fieldCount + 1}`,
        type: "text",
        required: false,
        placeholder: "Enter details…",
        description: "",
      },
    });
  };

  const openEditQuestion = (secIndex: number, fieldIndex: number) => {
    const field = form.sections[secIndex].fields[fieldIndex];
    setEditingQuestionState({
      isOpen: true,
      sectionIndex: secIndex,
      fieldIndex,
      field: JSON.parse(JSON.stringify(field)),
    });
  };

  const handleSaveQuestionModal = () => {
    const { sectionIndex, fieldIndex, field } = editingQuestionState;
    if (!field.label.trim()) {
      alert("Question label is required.");
      return;
    }
    markDirty();
    const sections = [...form.sections];
    if (fieldIndex >= 0) {
      sections[sectionIndex].fields[fieldIndex] = field;
    } else {
      sections[sectionIndex].fields.push(field);
    }
    setForm((prev) => ({ ...prev, sections }));
    setEditingQuestionState((prev) => ({ ...prev, isOpen: false }));
  };

  const handleMoveField = (secIndex: number, fieldIndex: number, direction: "up" | "down") => {
    markDirty();
    const sections = [...form.sections];
    const fields = [...sections[secIndex].fields];
    const targetIdx = direction === "up" ? fieldIndex - 1 : fieldIndex + 1;
    if (targetIdx < 0 || targetIdx >= fields.length) return;
    const temp = fields[fieldIndex];
    fields[fieldIndex] = fields[targetIdx];
    fields[targetIdx] = temp;
    sections[secIndex].fields = fields;
    setForm((prev) => ({ ...prev, sections }));
  };

  const handleRemoveField = (secIndex: number, fieldIndex: number) => {
    markDirty();
    const sections = [...form.sections];
    sections[secIndex].fields = sections[secIndex].fields.filter((_, i) => i !== fieldIndex);
    setForm((prev) => ({ ...prev, sections }));
  };

  return (
    <div className="space-y-8 font-dm-sans animate-in fade-in duration-300 pb-20">
      {/* ── 1. PAGE HEADER ─────────────────────────────────────── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-zinc-100">
        <div>
          <Link
            href="/admin/forms"
            className="inline-flex items-center gap-1.5 text-[15px] sm:text-sm text-zinc-400 hover:text-zinc-700 mb-3 transition-colors"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Forms
          </Link>
          <div className="flex items-center gap-3">
            <h1 className="text-[20px] sm:text-2xl font-semibold text-zinc-900 tracking-tight">
              {form.formTitle ? `${form.formTitle} Form` : "Custom Form Editor"}
            </h1>
            {hasUnsavedChanges && (
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-200 animate-in fade-in duration-200">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Unsaved Changes
              </span>
            )}
          </div>
          <p className="text-[15px] sm:text-sm text-zinc-500 mt-1">
            Configure form questions, field validations, candidate prerequisites, and Google Sheet integration.
          </p>
        </div>

        {/* Top Action CTAs */}
        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className={BTN_SECONDARY}
            title="Test interactive candidate modal experience"
          >
            <Eye size={14} />
            <span>Live Preview</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className={saveSuccess ? BTN_PRIMARY_SUCCESS : BTN_PRIMARY}
          >
            {isPending ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                <span>Saving…</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check size={15} />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>Save All Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Alert Banner */}
      {saveError && (
        <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-sm text-red-700 flex items-center gap-3 animate-in fade-in duration-200">
          <AlertCircle size={18} className="shrink-0 text-red-600" />
          <div className="flex-1">
            <p className="font-semibold">Unable to save form</p>
            <p className="text-xs text-red-600 mt-0.5">{saveError}</p>
          </div>
          <button type="button" onClick={() => setSaveError(null)} className="p-1 text-red-400 hover:text-red-700 rounded-lg">
            <X size={15} />
          </button>
        </div>
      )}

      {/* ── CARD 1: FORM IDENTITY & GOOGLE SHEETS ─────────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
        <SectionHeader
          eyebrow="Section 01"
          title="Form Identity & Google Sheet Integration"
          description="Set the public form title, studio branding, and the exact Google Sheet tab name where candidate submissions will be appended."
        />

        {/* 1.1 Main Settings */}
        <div className="space-y-5">
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
            Form Details & Connected Sheet
          </p>

          <FieldGrid cols={2}>
            <AdminInputField
              label="Form Title"
              required
              value={form.formTitle}
              onChange={(val) => updateFormField("formTitle", val)}
              helperText="Main heading displayed at the top of the candidate application modal."
              placeholder="e.g. Senior Colorist Application"
            />
            <AdminInputField
              label="Google Sheet Tab Name"
              required
              isCode
              value={form.sheetName}
              onChange={(val) => updateFormField("sheetName", val)}
              helperText="Submissions will append directly into this exact tab in your Google Sheet."
              placeholder="e.g. Senior Colorists"
            />
          </FieldGrid>

          <FieldGrid cols={3}>
            <AdminInputField
              label="Subtitle / Studio Branding"
              value={form.subtitle || ""}
              onChange={(val) => updateFormField("subtitle", val)}
              helperText="Branding line displayed beneath the form title."
              placeholder="Pixelogik Media & Advertising"
            />
            <AdminInputField
              label="Badge Eyebrow Tag"
              value={form.badge || ""}
              onChange={(val) => updateFormField("badge", val)}
              helperText="Small uppercase badge shown above the title."
              placeholder="HIRING APPLICATION FORM"
            />
            <AdminInputField
              label="Form ID Slug"
              isCode
              disabled={!isNew}
              value={form.id}
              onChange={(val) => isNew && updateFormField("id", val.toLowerCase().replace(/[^a-z0-9_-]/g, "-"))}
              helperText={isNew ? "Unique alphanumeric identifier." : "Fixed unique key identifier used to link roles, pages and CTAs."}
              placeholder="photographer-videographer"
            />
          </FieldGrid>
        </div>

        {/* 1.2 Where This Form Is Used */}
        {formPlacements.length > 0 && (
          <div className="pt-6 border-t border-zinc-100 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-zinc-500 uppercase tracking-wider">
              Used On:
            </span>
            {formPlacements.map((p, i) => {
              const Icon = PLACEMENT_ICONS[p.kind];
              return (
                <Link
                  key={`${p.kind}-${p.label}-${i}`}
                  href={p.href}
                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#267298]/8 text-[#267298] border border-[#267298]/15 text-xs font-medium hover:bg-[#267298]/15 transition-colors"
                >
                  <Icon size={11} />
                  <span>{p.label}</span>
                  <ExternalLink size={10} className="opacity-60" />
                </Link>
              );
            })}
          </div>
        )}
      </div>

      {/* ── CARD 2: PREREQUISITES & CANDIDATE NOTES ───────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
        <SectionHeader
          eyebrow="Section 02"
          title="Hiring Prerequisites & Candidate Notes"
          description="Bullet checklist displayed to candidates before they begin filling out the form to ensure they meet basic job requirements."
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPrerequisitesCollapsed((prev) => !prev)}
                className={BTN_SECONDARY}
                title={prerequisitesCollapsed ? "Expand prerequisites" : "Collapse prerequisites"}
              >
                {prerequisitesCollapsed ? (
                  <>
                    <ChevronDown size={14} className="text-[#267298]" />
                    <span>Expand</span>
                  </>
                ) : (
                  <>
                    <ChevronUp size={14} className="text-zinc-600" />
                    <span>Collapse</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleAddNote}
                className={BTN_PRIMARY}
              >
                <Plus size={14} />
                <span>Add Note</span>
              </button>
            </div>
          }
        />

        {!prerequisitesCollapsed && (
          <div className="space-y-4 animate-in fade-in duration-150">
            <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
              Requirements Checklist ({form.importantNotes?.length || 0})
            </p>

            <div className="border border-zinc-100 rounded-xl overflow-x-auto">
              <table className="w-full min-w-[720px] text-left border-collapse">
                <thead>
                  <tr className="bg-zinc-50/50 border-b border-zinc-100 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                    <th className="py-3 px-4 w-12">#</th>
                    <th className="py-3 px-4">Prerequisite / Hiring Instruction</th>
                    <th className="py-3 px-4 text-right w-36">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {(form.importantNotes || []).map((note, nIdx) => (
                    <tr key={nIdx} className="hover:bg-zinc-50/60 transition-colors">
                      <td className="py-3 px-4 font-mono text-zinc-400 text-xs">
                        {String(nIdx + 1).padStart(2, "0")}
                      </td>
                      <td className="py-3 px-4">
                        <input
                          type="text"
                          value={note}
                          onChange={(e) => handleUpdateNote(nIdx, e.target.value)}
                          placeholder="Enter candidate requirement…"
                          className="w-full bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-[#267298] text-[15px] sm:text-sm text-zinc-800 focus:outline-none transition-colors py-1"
                        />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleMoveNote(nIdx, "up")}
                            disabled={nIdx === 0}
                            className="p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-20 cursor-pointer"
                            title="Move up"
                          >
                            <MoveUp size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleMoveNote(nIdx, "down")}
                            disabled={nIdx === (form.importantNotes || []).length - 1}
                            className="p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-20 cursor-pointer"
                            title="Move down"
                          >
                            <MoveDown size={13} />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleRemoveNote(nIdx)}
                            className={BTN_GHOST_DELETE}
                            title="Delete note"
                          >
                            <Trash2 size={13} />
                            <span>Delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {(!form.importantNotes || form.importantNotes.length === 0) && (
              <div className="py-8 text-center border-2 border-dashed border-zinc-200 rounded-xl">
                <p className="text-xs text-zinc-400">
                  No prerequisites configured. Click &quot;Add Note&quot; to guide applicants.
                </p>
              </div>
            )}
          </div>
        )}

        {prerequisitesCollapsed && (
          <div className="flex items-center justify-between p-3.5 bg-zinc-50/70 border border-zinc-200/60 rounded-xl text-xs text-zinc-500">
            <span>
              <strong className="font-semibold text-zinc-700">{form.importantNotes?.length || 0}</strong> prerequisites configured.
            </span>
            <button
              type="button"
              onClick={() => setPrerequisitesCollapsed(false)}
              className="text-[#267298] hover:underline font-semibold cursor-pointer"
            >
              Click to expand & view
            </button>
          </div>
        )}
      </div>

      {/* ── CARD 3: FORM SECTIONS & QUESTIONS ─────────────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-8">
        <SectionHeader
          eyebrow="Section 03"
          title="Form Sections & Questions"
          description="Organize questions into progressive steps with clean field validations and Google Sheet column mapping."
          action={
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={toggleCollapseAll}
                className={BTN_SECONDARY}
                title={allSectionsCollapsed ? "Expand all sections" : "Collapse all sections"}
              >
                {allSectionsCollapsed ? (
                  <>
                    <ChevronsDown size={14} className="text-[#267298]" />
                    <span>Expand All</span>
                  </>
                ) : (
                  <>
                    <ChevronsUp size={14} className="text-zinc-600" />
                    <span>Collapse All</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={handleAddSection}
                className={BTN_PRIMARY}
              >
                <Plus size={14} />
                <span>Add New Section</span>
              </button>
            </div>
          }
        />

        <div className="space-y-6">
          {form.sections.map((section, sIdx) => {
            const isCollapsed = !!collapsedSections[sIdx];
            return (
              <div
                key={sIdx}
                className={`bg-zinc-50/50 border border-zinc-200/80 rounded-2xl transition-all ${
                  isCollapsed ? "p-5 space-y-0" : "p-6 space-y-6"
                }`}
              >
                {/* Section Sub-header */}
                <div
                  className={`flex flex-col sm:flex-row sm:items-start justify-between gap-4 ${
                    isCollapsed ? "pb-0 border-b-0" : "pb-4 border-b border-zinc-200"
                  }`}
                >
                  <div className="flex items-start gap-3 flex-1 min-w-0">
                    <button
                      type="button"
                      onClick={() => toggleCollapseSection(sIdx)}
                      className="w-8 h-8 rounded-xl bg-[#267298] text-white text-xs font-bold flex items-center justify-center shrink-0 mt-1 shadow-xs hover:bg-[#1a4f6a] transition-all cursor-pointer active:scale-95"
                      title={isCollapsed ? "Click to expand questions" : "Click to collapse questions"}
                    >
                      {String(sIdx + 1).padStart(2, "0")}
                    </button>
                    <div className="flex-1 space-y-2 min-w-0">
                      <div>
                        <div className="flex items-center gap-2">
                          <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                            Section {sIdx + 1} Title
                          </label>
                          <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-zinc-100 text-zinc-600 border border-zinc-200/80">
                            {section.fields.length} {section.fields.length === 1 ? "question" : "questions"}
                          </span>
                          {isCollapsed && (
                            <span className="text-[11px] text-zinc-400">
                              • Collapsed
                            </span>
                          )}
                        </div>
                        <input
                          type="text"
                          value={section.title}
                          onChange={(e) => {
                            markDirty();
                            const sections = [...form.sections];
                            sections[sIdx].title = e.target.value;
                            setForm((prev) => ({ ...prev, sections }));
                          }}
                          placeholder="Section Title (e.g. Personal Information)"
                          className="w-full text-base font-semibold text-zinc-900 bg-transparent border-b border-zinc-200 hover:border-zinc-300 focus:border-[#267298] focus:outline-none transition-colors pb-1"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-semibold uppercase tracking-wider text-zinc-400">
                          Section Guidance / Description
                        </label>
                        <input
                          type="text"
                          value={section.description || ""}
                          onChange={(e) => {
                            markDirty();
                            const sections = [...form.sections];
                            sections[sIdx].description = e.target.value;
                            setForm((prev) => ({ ...prev, sections }));
                          }}
                          placeholder="Guidance instructions displayed to candidate…"
                          className="w-full text-xs text-zinc-500 bg-transparent border-b border-transparent hover:border-zinc-300 focus:border-[#267298] focus:outline-none transition-colors pb-0.5"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleCollapseSection(sIdx)}
                      className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg border border-zinc-200 bg-white hover:bg-zinc-50 text-xs font-medium text-zinc-700 transition-all cursor-pointer shadow-xs active:scale-95"
                      title={isCollapsed ? "Expand section questions" : "Collapse section questions"}
                    >
                      {isCollapsed ? (
                        <>
                          <ChevronDown size={13} className="text-[#267298]" />
                          <span>Expand</span>
                        </>
                      ) : (
                        <>
                          <ChevronUp size={13} className="text-zinc-500" />
                          <span>Collapse</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSection(sIdx, "up")}
                      disabled={sIdx === 0}
                      className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-20 cursor-pointer text-zinc-600"
                      title="Move section up"
                    >
                      <MoveUp size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleMoveSection(sIdx, "down")}
                      disabled={sIdx === form.sections.length - 1}
                      className="p-1.5 rounded-lg border border-zinc-200 hover:bg-zinc-100 disabled:opacity-20 cursor-pointer text-zinc-600"
                      title="Move section down"
                    >
                      <MoveDown size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveSection(sIdx)}
                      className={BTN_GHOST_DELETE}
                      title="Delete section"
                    >
                      <Trash2 size={13} />
                      <span>Delete Section</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => openAddQuestion(sIdx)}
                      className={BTN_PRIMARY}
                    >
                      <Plus size={13} />
                      <span>Add Question</span>
                    </button>
                  </div>
                </div>

                {/* Questions Table */}
                {!isCollapsed && (
                  <div className="border border-zinc-200/90 bg-white rounded-xl overflow-x-auto shadow-xs animate-in fade-in duration-150">
                <table className="w-full min-w-[720px] text-left border-collapse">
                  <thead>
                    <tr className="bg-zinc-50/70 border-b border-zinc-200/80 text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                      <th className="py-3 px-4 w-12">#</th>
                      <th className="py-3 px-4">Question Label & Details</th>
                      <th className="py-3 px-4 w-36">Field Type</th>
                      <th className="py-3 px-4 w-28">Validation</th>
                      <th className="py-3 px-4 w-48">Google Sheet Column</th>
                      <th className="py-3 px-4 text-right w-44">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-zinc-100">
                    {section.fields.map((field, fIdx) => (
                      <tr key={field.id || fIdx} className="hover:bg-zinc-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono text-zinc-400 text-xs">
                          {String(fIdx + 1).padStart(2, "0")}
                        </td>
                        <td className="py-3.5 px-4 min-w-[200px]">
                          <p className="font-semibold text-zinc-900 text-sm">{field.label}</p>
                          {field.description && (
                            <p className="text-xs text-zinc-400 mt-0.5">{field.description}</p>
                          )}
                          {field.options && field.options.length > 0 && (
                            <div className="flex flex-wrap gap-1 mt-1.5">
                              {field.options.map((opt, oIdx) => (
                                <span
                                  key={oIdx}
                                  className="text-[10px] bg-zinc-100 text-zinc-600 px-1.5 py-0.5 rounded font-mono"
                                >
                                  {opt}
                                </span>
                              ))}
                              {field.hasOther && (
                                <span className="text-[10px] bg-amber-50 text-amber-700 px-1.5 py-0.5 rounded font-mono">
                                  + Other
                                </span>
                              )}
                            </div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-700 text-xs font-medium">
                            {FIELD_TYPE_OPTIONS.find((t) => t.value === field.type)?.label || field.type}
                          </span>
                        </td>
                        <td className="py-3.5 px-4">
                          {field.required ? (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#267298]/10 text-[#267298] text-xs font-semibold">
                              Required
                            </span>
                          ) : (
                            <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-zinc-100 text-zinc-400 text-xs font-medium">
                              Optional
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-xs font-mono text-zinc-700 bg-zinc-50 border border-zinc-200 px-2 py-1 rounded-lg">
                            <FileSpreadsheet size={12} className="text-emerald-600 shrink-0" />
                            <span className="truncate">{field.sheetColumn}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleMoveField(sIdx, fIdx, "up")}
                              disabled={fIdx === 0}
                              className="p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-20 cursor-pointer"
                              title="Move question up"
                            >
                              <MoveUp size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleMoveField(sIdx, fIdx, "down")}
                              disabled={fIdx === section.fields.length - 1}
                              className="p-1 text-zinc-400 hover:text-zinc-700 disabled:opacity-20 cursor-pointer"
                              title="Move question down"
                            >
                              <MoveDown size={13} />
                            </button>
                            <button
                              type="button"
                              onClick={() => openEditQuestion(sIdx, fIdx)}
                              className={BTN_GHOST_EDIT}
                              title="Configure question"
                            >
                              <Pencil size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleRemoveField(sIdx, fIdx)}
                              className={BTN_GHOST_DELETE}
                              title="Delete question"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {section.fields.length === 0 && (
                  <div className="py-10 text-center">
                    <p className="text-xs text-zinc-400">No questions in this section yet.</p>
                    <button
                      type="button"
                      onClick={() => openAddQuestion(sIdx)}
                      className="mt-3 inline-flex items-center gap-1.5 text-xs text-[#267298] hover:underline font-semibold cursor-pointer"
                    >
                      <Plus size={13} />
                      <span>Add First Question</span>
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        );
      })}
        </div>
      </div>

      {/* ── CARD 4: SUCCESS & CONFIRMATION SCREEN ─────────────── */}
      <div className="bg-white border border-zinc-100 rounded-2xl shadow-[0_1px_4px_rgba(0,0,0,0.04)] p-8 space-y-6">
        <SectionHeader
          eyebrow="Section 04"
          title="Success & Confirmation Screen"
          description="Message and next steps displayed to the candidate after successfully submitting their application into your Google Sheet."
        />

        <div className="space-y-5">
          <p className="text-[12px] sm:text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
            Candidate Success Feedback
          </p>

          <FieldGrid cols={2}>
            <AdminInputField
              label="Success Heading Title"
              required
              value={form.confirmation?.title || ""}
              onChange={(val) => updateConfirmationField("title", val)}
              helperText="Bold confirmation heading displayed to candidates after submitting."
              placeholder="Thank you for applying to Pixelogik."
            />
            <AdminInputField
              label="Contact / Inquiries Email"
              isCode
              value={form.confirmation?.contactEmail || ""}
              onChange={(val) => updateConfirmationField("contactEmail", val)}
              helperText="Support or careers email shown for applicant questions."
              placeholder="careers@pixelogik.ae"
            />
          </FieldGrid>

          <FieldGrid cols={1}>
            <AdminTextareaField
              label="Success Confirmation Message"
              value={form.confirmation?.message || ""}
              onChange={(val) => updateConfirmationField("message", val)}
              rows={3}
              helperText="Detailed thank-you message and recruitment timeline displayed after successful submission."
              placeholder="We've received your application. Our recruitment team will review..."
            />
          </FieldGrid>
        </div>
      </div>

      {/* ── 5. BOTTOM ACTIONS FOOTER ──────────────────────────── */}
      <div className="flex items-center justify-between gap-4 pt-6 border-t border-zinc-200">
        <Link href="/admin/forms" className={BTN_SECONDARY}>
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          <span>Back to Forms</span>
        </Link>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setPreviewOpen(true)}
            className={BTN_SECONDARY}
          >
            <Eye size={14} />
            <span>Live Preview</span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            disabled={isPending}
            className={saveSuccess ? BTN_PRIMARY_SUCCESS : BTN_PRIMARY}
          >
            {isPending ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                <span>Saving…</span>
              </>
            ) : saveSuccess ? (
              <>
                <Check size={15} />
                <span>Saved!</span>
              </>
            ) : (
              <>
                <Save size={15} />
                <span>Save All Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* ── MODAL: QUESTION CONFIGURATION DIALOG ───────────────── */}
      {editingQuestionState.isOpen && (
        <div className="fixed inset-0 z-[999999] bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl border border-zinc-100 max-w-2xl w-full min-h-[460px] max-h-[90vh] flex flex-col animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-zinc-100 flex items-center justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-widest text-zinc-400">
                  Section {editingQuestionState.sectionIndex + 1}
                </p>
                <h3 className="text-lg font-semibold text-zinc-900">
                  {editingQuestionState.fieldIndex >= 0 ? "Edit Question" : "Add New Question"}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setEditingQuestionState((prev) => ({ ...prev, isOpen: false }))}
                className="w-8 h-8 rounded-lg hover:bg-zinc-100 flex items-center justify-center text-zinc-400 hover:text-zinc-700"
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-5 overflow-y-auto flex-1">
              <div className="space-y-1.5">
                <label className="text-sm font-medium text-zinc-700">Question Label *</label>
                <input
                  type="text"
                  value={editingQuestionState.field.label}
                  onChange={(e) => {
                    const val = e.target.value;
                    const updates: Partial<CustomFormField> = { label: val };
                    if (!editingQuestionState.field.sheetColumn || editingQuestionState.field.sheetColumn.startsWith("Question ")) {
                      updates.sheetColumn = val.replace(/^\d+[\.\)]\s*/, "").trim();
                    }
                    setEditingQuestionState((prev) => ({
                      ...prev,
                      field: { ...prev.field, ...updates },
                    }));
                  }}
                  placeholder="e.g. 1. Full Name"
                  className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-xl px-3.5 py-2.5 text-sm text-zinc-900 transition-all outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">Field Type</label>
                  <CustomSelect
                    value={editingQuestionState.field.type}
                    onChange={(val) =>
                      setEditingQuestionState((prev) => ({
                        ...prev,
                        field: {
                          ...prev.field,
                          type: val as CustomFormField["type"],
                          options: ["radio", "checkbox", "dropdown"].includes(val)
                            ? prev.field.options && prev.field.options.length > 0
                              ? prev.field.options
                              : ["Option 1", "Option 2"]
                            : undefined,
                        },
                      }))
                    }
                    options={FIELD_TYPE_OPTIONS}
                    variant="modal"
                    portal={true}
                    enableSearch={false}
                    size="md"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">Google Sheet Column *</label>
                  <div className="relative">
                    <input
                      type="text"
                      value={editingQuestionState.field.sheetColumn}
                      onChange={(e) =>
                        setEditingQuestionState((prev) => ({
                          ...prev,
                          field: { ...prev.field, sheetColumn: e.target.value },
                        }))
                      }
                      placeholder="e.g. Full Name"
                      className="w-full pl-9 pr-3.5 py-2.5 bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] focus:ring-2 focus:ring-[#267298]/15 rounded-xl text-xs font-mono text-zinc-900 transition-all outline-none"
                    />
                    <FileSpreadsheet size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-emerald-600" />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">Placeholder Text</label>
                  <input
                    type="text"
                    value={editingQuestionState.field.placeholder || ""}
                    onChange={(e) =>
                      setEditingQuestionState((prev) => ({
                        ...prev,
                        field: { ...prev.field, placeholder: e.target.value },
                      }))
                    }
                    placeholder="e.g. Enter your legal name…"
                    className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] rounded-xl px-3.5 py-2 text-xs text-zinc-800 transition-all outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-sm font-medium text-zinc-700">Helper Description Note</label>
                  <input
                    type="text"
                    value={editingQuestionState.field.description || ""}
                    onChange={(e) =>
                      setEditingQuestionState((prev) => ({
                        ...prev,
                        field: { ...prev.field, description: e.target.value },
                      }))
                    }
                    placeholder="e.g. As shown on your passport"
                    className="w-full bg-zinc-50 hover:bg-white focus:bg-white border border-zinc-200 focus:border-[#267298] rounded-xl px-3.5 py-2 text-xs text-zinc-800 transition-all outline-none"
                  />
                </div>
              </div>

              {/* Required Switch */}
              <label className="flex items-center gap-2.5 cursor-pointer select-none pt-1">
                <input
                  type="checkbox"
                  checked={editingQuestionState.field.required}
                  onChange={(e) =>
                    setEditingQuestionState((prev) => ({
                      ...prev,
                      field: { ...prev.field, required: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 text-[#267298] rounded focus:ring-[#267298]"
                />
                <span className="text-sm font-medium text-zinc-700">Require candidates to answer this question</span>
              </label>

              {/* Choices Manager for Radio/Checkbox/Dropdown */}
              {["radio", "checkbox", "dropdown"].includes(editingQuestionState.field.type) && (
                <div className="pt-3 border-t border-zinc-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-semibold uppercase tracking-wider text-zinc-400">Choices & Options</p>
                    <button
                      type="button"
                      onClick={() =>
                        setEditingQuestionState((prev) => {
                          const opts = prev.field.options ? [...prev.field.options] : [];
                          opts.push(`Option ${opts.length + 1}`);
                          return { ...prev, field: { ...prev.field, options: opts } };
                        })
                      }
                      className="text-xs font-medium text-[#267298] hover:underline inline-flex items-center gap-1"
                    >
                      <Plus size={12} />
                      <span>Add Option</span>
                    </button>
                  </div>

                  <div className="space-y-2">
                    {(editingQuestionState.field.options || []).map((opt, oIdx) => (
                      <div key={oIdx} className="flex items-center gap-2">
                        <span className="w-5 h-5 rounded-full bg-zinc-100 text-zinc-500 text-[10px] flex items-center justify-center font-mono">
                          {oIdx + 1}
                        </span>
                        <input
                          type="text"
                          value={opt}
                          onChange={(e) => {
                            const val = e.target.value;
                            setEditingQuestionState((prev) => {
                              const opts = [...(prev.field.options || [])];
                              opts[oIdx] = val;
                              return { ...prev, field: { ...prev.field, options: opts } };
                            });
                          }}
                          placeholder={`Option ${oIdx + 1}`}
                          className="flex-1 bg-white border border-zinc-200 rounded-lg px-3 py-1.5 text-xs text-zinc-800 focus:outline-none focus:border-[#267298]"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setEditingQuestionState((prev) => {
                              const opts = (prev.field.options || []).filter((_, i) => i !== oIdx);
                              return { ...prev, field: { ...prev.field, options: opts } };
                            })
                          }
                          className="p-1 text-zinc-400 hover:text-red-600 rounded"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>

                  <label className="flex items-center gap-2 pt-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={editingQuestionState.field.hasOther === true}
                      onChange={(e) =>
                        setEditingQuestionState((prev) => ({
                          ...prev,
                          field: {
                            ...prev.field,
                            hasOther: e.target.checked,
                            otherLabel: e.target.checked ? prev.field.otherLabel || "Other (specify)" : undefined,
                          },
                        }))
                      }
                      className="w-3.5 h-3.5 text-[#267298] rounded focus:ring-[#267298]"
                    />
                    <span className="text-xs text-zinc-600">Allow candidate to write in a custom &quot;Other&quot; answer</span>
                  </label>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="px-6 py-4 border-t border-zinc-100 bg-zinc-50/50 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setEditingQuestionState((prev) => ({ ...prev, isOpen: false }))}
                className={BTN_SECONDARY}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveQuestionModal}
                className={BTN_PRIMARY}
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── LIVE PREVIEW MODAL ─────────────────────────────────── */}
      {previewOpen && (
        <CareersApplyModal
          isOpen={true}
          onClose={() => setPreviewOpen(false)}
          customSchema={form}
        />
      )}
    </div>
  );
}
