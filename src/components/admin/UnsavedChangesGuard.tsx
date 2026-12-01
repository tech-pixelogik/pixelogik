"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Save } from "lucide-react";

type Handlers = {
  onDraft?: () => void;
  onPublish?: () => void;
  onSave?: () => void;
};

type GuardState = { dirty: boolean; isPending: boolean };

type Ctx = {
  sync: (s: GuardState) => void;
  handlersRef: React.MutableRefObject<Handlers>;
};

const GuardContext = createContext<Ctx | null>(null);

type Target = { kind: "href"; href: string } | { kind: "back" };

/**
 * Wrap the admin area. Intercepts in-app link clicks, the browser Back button,
 * and tab close/refresh while a registered editor has unsaved changes, and shows
 * a dialog offering to save as draft / publish / discard.
 */
export function UnsavedChangesProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const handlersRef = useRef<Handlers>({});
  const [guard, setGuard] = useState<GuardState>({ dirty: false, isPending: false });
  const [target, setTarget] = useState<Target | null>(null);
  const [saving, setSaving] = useState(false);

  const guardRef = useRef(guard);
  guardRef.current = guard;
  const bypassRef = useRef(false);
  const sentinelRef = useRef(false);
  const ignorePopRef = useRef(false);
  const sawPendingRef = useRef(false);
  const targetRef = useRef<Target | null>(null);
  targetRef.current = target;

  const sync = useCallback((s: GuardState) => {
    setGuard((prev) => (prev.dirty === s.dirty && prev.isPending === s.isPending ? prev : s));
  }, []);

  // Must be referentially stable: useUnsavedGuard re-syncs whenever the context object changes,
  // and each sync updates this provider's state, so a fresh object per render looped forever
  // (Save/Publish stuck on "Saving…" with the page re-rendering endlessly).
  const ctxValue = useMemo<Ctx>(() => ({ sync, handlersRef }), [sync]);

  const proceed = useCallback(
    (t: Target, hard = false) => {
      // Leaving for good: stop guarding entirely so nothing can block the next navigation.
      bypassRef.current = true;
      guardRef.current = { dirty: false, isPending: false };
      setGuard({ dirty: false, isPending: false });
      setTarget(null);
      setSaving(false);
      if (t.kind === "href") {
        if (hard) {
          window.location.assign(t.href);
          return;
        }
        const from = window.location.pathname + window.location.search;
        router.push(t.href);
        // Safety net: if the client-side navigation didn't happen, do a full load.
        window.setTimeout(() => {
          if (window.location.pathname + window.location.search === from) {
            window.location.assign(t.href);
          }
        }, 1500);
      } else if (sentinelRef.current) {
        sentinelRef.current = false;
        ignorePopRef.current = false;
        window.history.go(-2);
      } else {
        window.history.back();
      }
    },
    [router]
  );

  // Reload / close tab
  useEffect(() => {
    if (!guard.dirty) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (bypassRef.current) return;
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [guard.dirty]);

  // Link clicks (capture phase so we run before Next's <Link> handler)
  useEffect(() => {
    if (!guard.dirty) return;
    const onClick = (e: MouseEvent) => {
      if (bypassRef.current || e.defaultPrevented) return;
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as Element | null)?.closest?.("a");
      if (!anchor) return;
      const rawHref = anchor.getAttribute("href");
      if (!rawHref || rawHref.startsWith("#")) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return; // external → beforeunload handles it
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      setTarget({ kind: "href", href: url.pathname + url.search + url.hash });
    };
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [guard.dirty]);

  // Browser Back button
  useEffect(() => {
    if (!guard.dirty) return;
    if (!sentinelRef.current) {
      window.history.pushState(window.history.state, "", window.location.href);
      sentinelRef.current = true;
    }
    const onPop = () => {
      if (ignorePopRef.current) {
        ignorePopRef.current = false;
        return;
      }
      if (bypassRef.current || !guardRef.current.dirty) return;
      // Stay on the page and ask first.
      window.history.pushState(window.history.state, "", window.location.href);
      setTarget((t) => t ?? { kind: "back" });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [guard.dirty]);

  // Once clean again, drop the extra history entry we added.
  useEffect(() => {
    if (guard.dirty || !sentinelRef.current || bypassRef.current) return;
    sentinelRef.current = false;
    ignorePopRef.current = true;
    window.history.back();
  }, [guard.dirty]);

  // Reset bypass after navigation completes / on editor change
  useEffect(() => {
    if (guard.dirty) bypassRef.current = false;
  }, [guard.dirty]);

  // Follow a save started from the dialog
  useEffect(() => {
    if (!saving || !targetRef.current) return;
    if (guard.isPending) {
      sawPendingRef.current = true;
      return;
    }
    if (!guard.dirty) {
      proceed(targetRef.current);
    } else if (sawPendingRef.current) {
      setSaving(false); // save failed; the editor already showed its error
    }
  }, [saving, guard, proceed]);

  // If the handler never went pending (e.g. validation bailed), stop waiting.
  useEffect(() => {
    if (!saving) return;
    const t = window.setTimeout(() => {
      if (!sawPendingRef.current) setSaving(false);
    }, 800);
    return () => window.clearTimeout(t);
  }, [saving]);

  useEffect(() => {
    if (!target) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !saving) setTarget(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [target, saving]);

  const runSave = (which: keyof Handlers) => {
    const fn = handlersRef.current[which];
    if (!fn) return;
    sawPendingRef.current = false;
    setSaving(true);
    fn();
  };

  const h = handlersRef.current;
  const hasDraftPublish = !!(h.onDraft && h.onPublish);

  return (
    <GuardContext.Provider value={ctxValue}>
      {children}
      {target && (
        <div
          className="fixed inset-0 z-[200] flex items-end sm:items-center justify-center p-0 sm:p-4 bg-zinc-900/50 backdrop-blur-[2px]"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="unsaved-title"
          aria-describedby="unsaved-desc"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget && !saving) setTarget(null);
          }}
        >
          <div className="w-full sm:max-w-[440px] bg-white rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden">
            <div className="px-6 pt-7 pb-5 text-center">
              <div className="mx-auto w-12 h-12 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center ring-8 ring-amber-50">
                <AlertTriangle size={22} />
              </div>
              <h2 id="unsaved-title" className="mt-5 text-[19px] font-semibold text-zinc-900 tracking-tight">
                Save your changes?
              </h2>
              <p id="unsaved-desc" className="mt-2 text-sm leading-relaxed text-zinc-500">
                {hasDraftPublish
                  ? "You have unsaved edits on this page. Save them as a draft to keep working later, or publish them to make them live."
                  : "You have unsaved edits on this page. Save them before you leave or they will be lost."}
              </p>
            </div>

            <div className="px-6 pb-4 flex flex-col gap-2.5">
              {hasDraftPublish ? (
                <>
                  <button
                    type="button"
                    autoFocus
                    disabled={saving}
                    onClick={() => runSave("onPublish")}
                    className="w-full inline-flex items-center justify-center gap-2 h-11 text-sm font-semibold text-white bg-[#267298] rounded-xl shadow-sm hover:bg-[#1a4f6a] active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
                  >
                    <Check size={16} /> {saving ? "Saving…" : "Publish & Leave"}
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => runSave("onDraft")}
                    className="w-full inline-flex items-center justify-center gap-2 h-11 text-sm font-medium text-zinc-800 border border-zinc-300 rounded-xl hover:bg-zinc-50 active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
                  >
                    <Save size={16} /> {saving ? "Saving…" : "Save as Draft & Leave"}
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  autoFocus
                  disabled={saving}
                  onClick={() => runSave("onSave")}
                  className="w-full inline-flex items-center justify-center gap-2 h-11 text-sm font-semibold text-white bg-[#267298] rounded-xl shadow-sm hover:bg-[#1a4f6a] active:scale-[0.99] transition disabled:opacity-60 cursor-pointer"
                >
                  <Save size={16} /> {saving ? "Saving…" : "Save & Leave"}
                </button>
              )}
            </div>

            <div className="flex items-center justify-between gap-3 px-6 py-3.5 bg-zinc-50 border-t border-zinc-100">
              <button
                type="button"
                disabled={saving}
                onClick={() => target && proceed(target, true)}
                className="text-sm font-medium text-red-600 hover:text-red-700 hover:underline underline-offset-4 disabled:opacity-50 cursor-pointer"
              >
                Discard changes
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => setTarget(null)}
                className="text-sm font-medium text-zinc-700 hover:text-zinc-900 px-3 py-1.5 rounded-lg hover:bg-zinc-200/60 disabled:opacity-50 cursor-pointer"
              >
                Keep editing
              </button>
            </div>
          </div>
        </div>
      )}
    </GuardContext.Provider>
  );
}

/**
 * Register an editor with the guard. Pass onDraft + onPublish for draft/publish
 * pages, or onSave for pages with a single save button.
 */
export function useUnsavedGuard({
  dirty,
  isPending = false,
  onDraft,
  onPublish,
  onSave,
}: {
  dirty: boolean;
  isPending?: boolean;
} & Handlers) {
  const ctx = useContext(GuardContext);

  // Always point at the latest closures.
  useEffect(() => {
    if (!ctx) return;
    ctx.handlersRef.current = { onDraft, onPublish, onSave };
  });

  useEffect(() => {
    if (!ctx) return;
    ctx.sync({ dirty, isPending });
  }, [ctx, dirty, isPending]);

  useEffect(() => {
    if (!ctx) return;
    return () => {
      ctx.sync({ dirty: false, isPending: false });
      ctx.handlersRef.current = {};
    };
  }, [ctx]);
}
