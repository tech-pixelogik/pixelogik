import { getContactContent } from "./actions";
import { getCustomForms } from "@/app/admin/forms/actions";
import type { CustomFormSchema } from "@/lib/forms/customFormSchemas";
import ContactRichEditor from "./ContactRichEditor";
import { DEFAULT_CONTACT_CONTENT, ContactPageData } from "@/types/contact";

export const dynamic = "force-dynamic";

export default async function ContactContentEditorPage() {
  let content: ContactPageData = DEFAULT_CONTACT_CONTENT;
  let forms: CustomFormSchema[] = [];

  try {
    const [fetched, fetchedForms] = await Promise.all([
      getContactContent(),
      getCustomForms(),
    ]);
    if (fetched) {
      content = fetched;
    }
    forms = fetchedForms || [];
  } catch (err) {
    console.error("Error fetching contact page content for editor:", err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <ContactRichEditor initialContent={content} availableForms={forms} />
    </div>
  );
}

