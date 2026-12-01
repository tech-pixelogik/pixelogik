"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useUnsavedGuard } from "@/components/admin/UnsavedChangesGuard";
import {
  GripVertical,
  Check,
  ChevronDown,
  ExternalLink,
  Loader2,
  Pencil,
  Plus,
  Settings2,
  Tag,
  Trash2,
  X,
} from "lucide-react";
import { saveProjectOptions } from "./actions";
import { cleanOptionList, type ProjectOptions } from "./projectOptions";
import { BTN_PRIMARY } from "./ProjectsManager";
import { useDragReorder, arrayMove } from "@/hooks/useDragReorder";

function OptionListEditor({
  label,
  items,
  onChange,
}: {
  label: string;
  items: string[];
  onChange: (next: string[]) => void;
}) {
  const [newValue, setNewValue] = useState("");
  const [editIndex, setEditIndex] = useState<number | null>(null);
  const [editValue, setEditValue] = useState("");
  const [error, setError] = useState("");

  const exists = (value: string, ignoreIndex?: number) =>
    items.some((it, i) => i !== ignoreIndex && it.toLowerCase() === value.toLowerCase());

  const { getRowProps } = useDragReorder((from, to) => {
    onChange(arrayMove(items, from, to));
    setEditIndex(null);
  });

  const addOption = () => {
    const value = newValue.trim();
    if (!value) return;
    if (exists(value)) {
      setError("That option already exists.");
      return;
    }
    onChange([...items, value]);
    setNewValue("");
    setError("");
  };

  const commitEdit = (idx: number) => {
    const value = editValue.trim();
    if (!value) return;
    if (exists(value, idx)) {
      setError("That option already exists.");
      return;
    }
    onChange(items.map((it, i) => (i === idx ? value : it)));
    setEditIndex(null);
    setError("");
  };

  return (
    <div className="space-y-2">
      <h4 className="text-[13px] sm:text-xs font-semibold uppercase tracking-wider text-zinc-500">
        {label} options
      </h4>
      {items.length === 0 && (
        <p className="text-[13px] sm:text-xs text-zinc-400 py-2">
          No {label.toLowerCase()} options yet. Add one below.
        </p>
      )}
      {items.map((item, idx) => {
        const rowDnd = getRowProps(idx);
        return (
          <div key={`${item}-${idx}`} className="flex items-center gap-2 group">
            {editIndex === idx ? (
              <>
                <input
                  type="text"
                  value={editValue}
                  onChange={(e) => setEditValue(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      commitEdit(idx);
                    }
                    if (e.key === "Escape") setEditIndex(null);
                  }}
                  autoFocus
                  className="flex-1 bg-zinc-50 border border-[#267298] rounded-lg px-3 py-1.5 text-[15px] sm:text-sm focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => commitEdit(idx)}
                  className="px-3 py-1.5 text-[13px] sm:text-xs font-medium bg-[#267298] text-white rounded-lg hover:bg-[#1a4f6a] transition-all cursor-pointer"
                >
                  Save
                </button>
                <button
                  type="button"
                  onClick={() => setEditIndex(null)}
                  className="p-1.5 text-zinc-400 hover:text-zinc-600 rounded-lg hover:bg-zinc-100 cursor-pointer"
                >
                  <X size={14} />
                </button>
              </>
            ) : (
              <div
                {...rowDnd}
                className={`flex-1 min-w-0 flex items-center gap-1 pl-2 pr-2 py-1.5 rounded-xl bg-zinc-50 border border-zinc-100 ${rowDnd.className}`}
              >
                <div className="flex-1 min-w-0 flex items-center gap-2">
                  <GripVertical size={14} className="text-zinc-300 group-hover:text-zinc-500 shrink-0" aria-label="Drag to reorder" />
                  <Tag size={12} className="text-[#267298] shrink-0" />
                  <span className="text-[15px] sm:text-sm font-medium text-zinc-800 truncate">{item}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setEditIndex(idx);
                    setEditValue(item);
                    setError("");
                  }}
                  className="p-1.5 text-zinc-400 hover:text-[#267298] rounded-lg hover:bg-zinc-100 transition-all cursor-pointer"
                  title="Rename"
                >
                  <Pencil size={13} />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      !confirm(
                        `Remove "${item}" from ${label} options? Projects already using it keep their current value.`
                      )
                    )
                      return;
                    onChange(items.filter((_, i) => i !== idx));
                  }}
                  className="p-1.5 text-zinc-400 hover:text-red-500 rounded-lg hover:bg-red-50 transition-all cursor-pointer"
                  title="Delete"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            )}
          </div>
        );
      })}

      <div className="flex items-center gap-2 pt-2">
        <input
          type="text"
          value={newValue}
          onChange={(e) => {
            setNewValue(e.target.value);
            setError("");
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              addOption();
            }
          }}
          placeholder={`Add new ${label.toLowerCase()} option…`}
          className="flex-1 bg-zinc-50 border border-zinc-200 rounded-xl px-3.5 py-2 text-[15px] sm:text-sm focus:bg-white focus:outline-none focus:border-[#267298] placeholder:text-zinc-400"
        />
        <button type="button" onClick={addOption} className={BTN_PRIMARY}>
          <Plus size={14} />
          <span>Add</span>
        </button>
      </div>
      {error && <p className="text-[12px] sm:text-[11px] text-red-500 font-medium">{error}</p>}
    </div>
  );
}

export default function ProjectOptionsManager({
  initialOptions,
}: {
  initialOptions: ProjectOptions;
}) {
  const [categories, setCategories] = useState<string[]>(initialOptions.categories || []);
  const [services, setServices] = useState<string[]>(initialOptions.services || []);
  const [savedCategories, setSavedCategories] = useState<string[]>(initialOptions.categories || []);
  const [savedServices, setSavedServices] = useState<string[]>(initialOptions.services || []);
  const [isOpen, setIsOpen] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; msg: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const dirty =
    JSON.stringify(cleanOptionList(categories)) !== JSON.stringify(cleanOptionList(savedCategories)) ||
    JSON.stringify(cleanOptionList(services)) !== JSON.stringify(cleanOptionList(savedServices));

  useUnsavedGuard({ dirty, isPending, onSave: () => save() });

  const save = () => {
    setStatus(null);
    startTransition(async () => {
      const res = await saveProjectOptions({ categories, services });
      if (res.success && res.options) {
        setCategories(res.options.categories);
        setSavedCategories(res.options.categories);
        setServices(res.options.services || []);
        setSavedServices(res.options.services || []);
        setStatus({
          ok: true,
          msg: "Options saved. They now appear in every project's Category and Services dropdowns.",
        });
        setTimeout(() => setStatus(null), 3500);
      } else {
        setStatus({ ok: false, msg: res.error || "Couldn't save options." });
      }
    });
  };

  return (
    <div className="border border-zinc-200 rounded-2xl overflow-hidden bg-white">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center justify-between px-6 py-4 bg-zinc-50/80 hover:bg-zinc-100/80 transition-colors text-left cursor-pointer"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <Settings2 size={16} className="text-[#267298]" />
          <span className="text-[15px] sm:text-sm font-semibold text-zinc-900">
            Manage Dropdown Options
          </span>
          <span className="text-[13px] sm:text-xs text-zinc-500 font-normal">
            — add, rename, reorder or delete the choices in each project&apos;s Category and Services dropdowns
          </span>
          {dirty && (
            <span className="text-[12px] sm:text-[11px] font-medium text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
              Unsaved changes
            </span>
          )}
        </div>
        <ChevronDown
          size={16}
          className={`text-zinc-400 transition-transform ${isOpen ? "rotate-180" : ""}`}
        />
      </button>

      {isOpen && (
        <div className="p-6 space-y-5 bg-white border-t border-zinc-100">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-3 rounded-xl bg-sky-50/60 border border-sky-100 text-[13px] sm:text-xs text-zinc-600">
            <span>
              Category and Services choices for the project dropdowns are managed here. They are separate from your main Services listings, so changes here never affect the Services page (and vice versa).
            </span>
            <Link
              href="/admin/services"
              className="inline-flex items-center gap-1 font-semibold text-[#267298] hover:text-[#1a4f6a] shrink-0"
            >
              <span>Open Services page</span>
              <ExternalLink size={12} />
            </Link>
          </div>

          <OptionListEditor label="Category" items={categories} onChange={setCategories} />

          <div className="border-t border-zinc-100" />

          <OptionListEditor label="Services" items={services} onChange={setServices} />

          {status && (
            <div
              className={`flex items-center gap-2 p-3 border text-[13px] sm:text-xs font-semibold rounded-xl ${
                status.ok
                  ? "bg-emerald-50 border-emerald-200 text-emerald-800"
                  : "bg-red-50 border-red-200 text-red-800"
              }`}
            >
              {status.ok ? (
                <Check size={15} className="text-emerald-600" />
              ) : (
                <X size={15} className="text-red-600" />
              )}
              <span>{status.msg}</span>
            </div>
          )}

          <div className="flex items-center justify-between gap-3 pt-1">
            <p className="text-[12px] sm:text-[11px] text-zinc-400">
              Changes are saved when you click <strong>Save Options</strong>.
            </p>
            <button
              type="button"
              onClick={save}
              disabled={isPending || !dirty}
              className={BTN_PRIMARY}
            >
              {isPending ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              <span>Save Options</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
