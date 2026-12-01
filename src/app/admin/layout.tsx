import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { LogOut } from 'lucide-react'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { UnsavedChangesProvider } from '@/components/admin/UnsavedChangesGuard'
import { logout } from '@/app/login/actions'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = createClient()
  const { data: { user }, error } = await supabase.auth.getUser()
  
  if (error || !user) {
    redirect('/login')
  }

  return (
    <UnsavedChangesProvider>
    <div className="min-h-screen bg-zinc-50/50 text-zinc-900 flex flex-col md:flex-row font-dm-sans selection:bg-indigo-500/20 relative isolate">
      
      {/* Ultra-modern mesh gradient background */}
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden -z-10 pointer-events-none fixed">
        <div className="absolute top-[-20%] left-[-10%] w-[50%] h-[50%] bg-indigo-100/40 rounded-full blur-[120px] mix-blend-multiply opacity-70"></div>
        <div className="absolute bottom-[-10%] right-[-5%] w-[40%] h-[60%] bg-violet-100/40 rounded-full blur-[100px] mix-blend-multiply opacity-70"></div>
      </div>

      {/* Mobile Top Navigation Bar */}
      <div className="md:hidden flex items-center justify-between px-6 py-4 bg-white/80 backdrop-blur-xl border-b border-zinc-200/60 sticky top-0 z-30">
        <Link href="/" className="relative w-28 h-8 block">
          <Image 
            src="/images/logo.png" 
            alt="Pixelogik Logo" 
            fill 
            className="object-contain object-left brightness-0" 
            priority
          />
        </Link>
        <form action={logout}>
          <button 
            type="submit"
            className="flex items-center gap-2 px-3 py-1.5 rounded-xl text-zinc-600 hover:bg-zinc-100 text-sm font-medium transition-colors cursor-pointer"
          >
            <LogOut size={16} />
            <span>Log Out</span>
          </button>
        </form>
      </div>

      {/* Floating Glassmorphic Sidebar */}
      <AdminSidebar logoutAction={logout} />

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-h-screen min-w-0">
        {/* Page Content */}
        <main className="flex-1 p-8">
          {children}
        </main>
      </div>
    </div>
    </UnsavedChangesProvider>
  )
}
