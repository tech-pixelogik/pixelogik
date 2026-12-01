import { getPortfolioContent } from './actions';
import PortfolioRichEditor from './PortfolioRichEditor';

export const dynamic = 'force-dynamic';

export default async function PortfolioEditorPage() {
  let content: any = {};
  try {
    content = (await getPortfolioContent()) || {};
  } catch (err) {
    console.error('Error fetching portfolio content for editor:', err);
    content = {};
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <PortfolioRichEditor initialContent={content} />
    </div>
  );
}


