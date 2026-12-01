import { getCallToActionContent } from "@/app/admin/call-to-action/actions";
import { getCustomForms } from "@/app/admin/forms/actions";
import CallToActionRichEditor from "@/app/admin/call-to-action/CallToActionRichEditor";

export const dynamic = "force-dynamic";

export default async function CallToActionDirectAdminPage() {
  let content: any = {};
  let forms: any = [];

  try {
    const results = await Promise.all([
      getCallToActionContent(),
      getCustomForms(),
    ]);
    content = results[0] || {};
    forms = results[1] || [];
  } catch (err) {
    console.error("Error fetching call to action content for direct page editor:", err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <CallToActionRichEditor initialContent={content} availableForms={forms} />
    </div>
  );
}
