import React from "react";
import Link from "next/link";
import { getCustomFormById } from "@/app/admin/forms/actions";
import { getFormPlacements } from "@/app/admin/forms/formPlacements";
import FormDetailEditor from "@/app/admin/forms/FormDetailEditor";

export const dynamic = "force-dynamic";

interface Props {
  params: {
    id: string;
  };
}

export default async function AdminFormEditPage({ params }: Props) {
  const formId = params?.id ? decodeURIComponent(params.id) : "";
  const [form, placements] = await Promise.all([
    getCustomFormById(formId).catch(() => null),
    getFormPlacements().catch(() => []),
  ]);

  if (!form) {
    return (
      <div className="max-w-4xl mx-auto py-20 text-center font-dm-sans space-y-4">
        <div className="w-12 h-12 rounded-2xl bg-zinc-100 text-zinc-400 flex items-center justify-center mx-auto">
          <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <h2 className="text-xl font-bold text-zinc-900">Form Not Found</h2>
        <p className="text-sm text-zinc-500 max-w-md mx-auto">
          The requested form with ID <code className="font-mono text-zinc-700 bg-zinc-100 px-2 py-0.5 rounded">{formId}</code> does not exist or has been removed.
        </p>
        <div className="pt-4">
          <Link
            href="/admin/forms"
            className="inline-flex items-center gap-2 h-9 px-4 bg-[#267298] text-white text-sm font-medium rounded-xl hover:bg-[#1a4f6a] transition-all"
          >
            Back to Forms CMS
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500 pb-16">
      <FormDetailEditor initialForm={form} placements={placements} />
    </div>
  );
}
