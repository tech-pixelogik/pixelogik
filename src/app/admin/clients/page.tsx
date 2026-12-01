import { getClientsContent } from '@/app/admin/clients/actions'
import ClientsRichEditor from '@/app/admin/clients/ClientsRichEditor'

export const dynamic = 'force-dynamic'

export default async function ClientsAdminPage() {
  let content: any = {}
  try {
    content = (await getClientsContent()) || {}
  } catch (err) {
    console.error('Error fetching clients content for editor:', err)
    content = {}
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 font-dm-sans animate-in fade-in duration-500">
      <ClientsRichEditor initialContent={content} />
    </div>
  )
}
