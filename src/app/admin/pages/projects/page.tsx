import { getProjectsContent } from './actions';
import ProjectsRichEditor from './ProjectsRichEditor';

export const dynamic = 'force-dynamic';

export default async function ProjectsContentEditorPage() {
  let content: any = {};
  try {
    content = (await getProjectsContent()) || {};
  } catch (err) {
    console.error('Error fetching projects page content for editor:', err);
    content = {};
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <ProjectsRichEditor initialContent={content} />
    </div>
  );
}


