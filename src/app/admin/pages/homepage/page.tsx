import { getHomepageContent } from './actions'
import HomepageRichEditor from './HomepageRichEditor'

export const dynamic = 'force-dynamic'

export default async function ContentEditorPage() {
  let content: any = {}

  try {
    content = (await getHomepageContent()) || {}
  } catch (err) {
    console.error('Error fetching homepage content for editor:', err)
    content = {}
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <HomepageRichEditor initialContent={content} />
    </div>
  )
}
