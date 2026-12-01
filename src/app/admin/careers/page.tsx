import { getCareersContent } from "@/app/admin/pages/careers/actions";
import CareersRichEditor from "@/app/admin/pages/careers/CareersRichEditor";

export const dynamic = "force-dynamic";

export default async function CareersDirectAdminPage() {
  let content: any = {};
  try {
    content = (await getCareersContent()) || {};
  } catch (err) {
    console.error("Error fetching careers content for admin editor:", err);
    content = {};
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <CareersRichEditor initialContent={content} />
    </div>
  );
}
