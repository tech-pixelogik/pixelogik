import { getTeamContent } from "@/app/admin/team/actions";
import TeamRichEditor from "@/app/admin/team/TeamRichEditor";

export const dynamic = "force-dynamic";

export default async function TeamDirectAdminPage() {
  let content: any = {};
  try {
    content = (await getTeamContent()) || {};
  } catch (err) {
    console.error("Error fetching team content for editor:", err);
    content = {};
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <TeamRichEditor initialContent={content} />
    </div>
  );
}
