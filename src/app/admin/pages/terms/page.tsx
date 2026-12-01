import LegalEditor from "../_legal/LegalEditor";
import { getLegalContent } from "../_legal/actions";

export const dynamic = "force-dynamic";

export default async function TermsEditorPage() {
  const content = await getLegalContent("terms");
  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <LegalEditor pageId="terms" pageName="Terms & Conditions" pagePath="/terms" initialContent={content} />
    </div>
  );
}
