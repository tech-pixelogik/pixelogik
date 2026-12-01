"use client";

import React from "react";
import { Check, Save } from "lucide-react";

const BTN_PRIMARY =
  "inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all active:scale-95 shrink-0 shadow-sm disabled:opacity-50 cursor-pointer";
const BTN_PRIMARY_SUCCESS =
  "inline-flex items-center gap-2 h-9 px-4 bg-emerald-600 text-white text-[15px] sm:text-sm font-medium rounded-xl hover:bg-emerald-700 transition-all active:scale-95 shrink-0 shadow-sm cursor-pointer";
const BTN_SECONDARY =
  "inline-flex items-center gap-2 h-9 px-4 text-[15px] sm:text-sm font-medium text-zinc-700 border border-zinc-200 rounded-xl hover:bg-zinc-50 transition-all active:scale-95 shrink-0 disabled:opacity-50 cursor-pointer";

type Mode = "draft" | "publish";

export function DraftPublishButtons({
  isPending,
  pendingMode,
  savedSuccess,
  savedMode,
  onDraft,
  onPublish,
  draftDisabled = false,
  publishDisabled = false,
}: {
  isPending: boolean;
  pendingMode: Mode;
  savedSuccess: boolean;
  savedMode: Mode;
  onDraft: () => void;
  onPublish: () => void;
  draftDisabled?: boolean;
  publishDisabled?: boolean;
}) {
  const draftDone = savedSuccess && savedMode === "draft";
  const publishDone = savedSuccess && savedMode === "publish";
  const spinner = (cls: string) => <div className={`w-3.5 h-3.5 border-2 ${cls} border-t-transparent rounded-full animate-spin`} />;

  return (
    <div className="flex items-center gap-2 shrink-0">
      <button
        type="button"
        onClick={onDraft}
        disabled={isPending || draftDisabled}
        title="Save your edits privately. The live website keeps showing the last published version."
        className={BTN_SECONDARY}
      >
        {isPending && pendingMode === "draft" ? (
          <>{spinner("border-zinc-500")}<span>Saving…</span></>
        ) : draftDone ? (
          <><Check size={14} /><span>Draft Saved</span></>
        ) : (
          <><Save size={14} /><span>Save Draft</span></>
        )}
      </button>
      <button
        type="button"
        onClick={onPublish}
        disabled={isPending || publishDisabled}
        title="Make your edits live on the website."
        className={publishDone ? BTN_PRIMARY_SUCCESS : BTN_PRIMARY}
      >
        {isPending && pendingMode === "publish" ? (
          <>{spinner("border-white")}<span>Publishing…</span></>
        ) : publishDone ? (
          <><Check size={14} /><span>Published!</span></>
        ) : (
          <><Check size={14} /><span>Publish</span></>
        )}
      </button>
    </div>
  );
}

export function DraftBadge({ show, savedAt }: { show: boolean; savedAt?: string }) {
  if (!show) return null;
  return (
    <div
      title="Draft changes are saved but not visible on the live website until you click Publish."
      className="flex items-center gap-1.5 text-[12px] sm:text-[11px] font-medium text-violet-700 bg-violet-50 px-2.5 py-0.5 rounded-md border border-violet-200 shrink-0"
    >
      <span className="w-1.5 h-1.5 rounded-full bg-violet-500" />
      Draft · not live{savedAt ? ` · saved ${new Date(savedAt).toLocaleString()}` : ""}
    </div>
  );
}
