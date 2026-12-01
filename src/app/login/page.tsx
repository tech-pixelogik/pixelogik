import { login } from './actions'

export default function LoginPage({ searchParams }: { searchParams: { error?: string } }) {
  return (
    <div className="min-h-screen bg-[#111111] flex flex-col justify-center py-12 sm:px-6 lg:px-8 relative overflow-hidden font-dm-sans">
      {/* Subtle Background Elements */}
      <div className="absolute top-[-20%] left-[-10%] w-[800px] h-[800px] bg-gradient-to-br from-[#1E5A78]/20 to-transparent rounded-full blur-[120px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-10%] w-[600px] h-[600px] bg-gradient-to-tl from-[#267298]/10 to-transparent rounded-full blur-[100px] pointer-events-none"></div>

      <div className="sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <h2 
          className="mt-6 text-center text-[31px] sm:text-[42px] font-semibold tracking-[-0.04em] bg-clip-text text-transparent"
          style={{
            fontFamily: "var(--font-schibsted-grotesk)",
            backgroundImage: "linear-gradient(to right, #267298 0%, #FFFFFF 50%)"
          }}
        >
          Welcome Back
        </h2>
        <p className="mt-3 text-center text-[20px] sm:text-[18px] text-white/60 tracking-[-0.02em]">
          Sign in to access your dashboard
        </p>
      </div>

      <div className="mt-10 sm:mx-auto sm:w-full sm:max-w-md relative z-10">
        <div className="bg-white/[0.02] backdrop-blur-3xl py-10 px-8 shadow-2xl sm:rounded-[24px] border border-white/[0.08]">
          
          {searchParams?.error && (
            <div className="mb-6 p-4 rounded-[12px] bg-red-500/10 border border-red-500/30 text-red-400 text-[15px] sm:text-sm text-center">
              {searchParams.error}
            </div>
          )}

          <form className="space-y-6">
            <div>
              <label htmlFor="email" className="block text-[17px] sm:text-[15px] font-medium text-white/80 mb-2 tracking-wide">
                EMAIL ADDRESS
              </label>
              <div className="mt-1 relative group">
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  className="appearance-none block w-full px-5 py-4 border border-white/[0.12] rounded-[14px] placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-[#267298] focus:border-[#267298] text-[18px] sm:text-[16px] bg-black/40 text-white transition-all duration-300 group-hover:border-white/30"
                  placeholder="Enter your email"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="block text-[17px] sm:text-[15px] font-medium text-white/80 mb-2 tracking-wide">
                PASSWORD
              </label>
              <div className="mt-1 relative group">
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  className="appearance-none block w-full px-5 py-4 border border-white/[0.12] rounded-[14px] placeholder-white/30 focus:outline-none focus:ring-1 focus:ring-[#267298] focus:border-[#267298] text-[18px] sm:text-[16px] bg-black/40 text-white transition-all duration-300 group-hover:border-white/30"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <div className="pt-4">
              <button
                formAction={login}
                className="w-full flex justify-center items-center py-4 px-4 border border-transparent rounded-[14px] shadow-lg text-[18px] sm:text-[16px] font-semibold text-[#111111] bg-white hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#111111] focus:ring-white transition-all duration-300 hover:scale-[1.02] tracking-wide"
              >
                Sign In
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
