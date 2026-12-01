import { getAboutContent } from './actions'
import AboutRichEditor from './AboutRichEditor'

export const dynamic = 'force-dynamic'

export default async function AboutContentEditorPage() {
  let content: any = {}
  try {
    content = (await getAboutContent()) || {}
  } catch (err) {
    console.error('Error fetching about page content for editor:', err)
    content = {}
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <AboutRichEditor initialContent={content} />
    </div>
  )
}
