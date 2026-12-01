import { getServicesContent } from './actions';
import ServicesRichEditor from './ServicesRichEditor';

export const dynamic = 'force-dynamic';

export default async function ServicesContentEditorPage() {
  let content: any = {};
  try {
    content = (await getServicesContent()) || {};
  } catch (err) {
    console.error('Error fetching services page content for editor:', err);
    content = {};
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <ServicesRichEditor initialContent={content} />
    </div>
  );
}


