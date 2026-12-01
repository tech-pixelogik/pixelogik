import { getCareersContent } from './actions';
import { getCustomForms } from '@/app/admin/forms/actions';
import CareersRichEditor from './CareersRichEditor';

export const dynamic = 'force-dynamic';

export default async function CareersContentEditorPage() {
  let content: any = {};
  let forms: any = [];

  try {
    const results = await Promise.all([
      getCareersContent(),
      getCustomForms(),
    ]);
    content = results[0] || {};
    forms = results[1] || [];
  } catch (err) {
    console.error('Error fetching careers editor data:', err);
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <CareersRichEditor initialContent={content} availableForms={forms} />
    </div>
  );
}
