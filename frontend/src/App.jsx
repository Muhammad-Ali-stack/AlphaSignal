import { useState } from 'react'
import Analyze from './pages/Analyze'
import Evaluate from './pages/Evaluate'
import { Search, BarChart2, ChevronRight } from 'lucide-react'

const NAV = [
  { id: 'analyze', label: 'Analyze',  icon: Search,   desc: 'Earnings call AI signal' },
  { id: 'evaluate', label: 'Evaluate', icon: BarChart2, desc: 'Model performance report' },
]

export default function App() {
  const [tab, setTab] = useState('analyze')

  return (
    <div className="flex min-h-screen w-full bg-zinc-950 text-zinc-100">
      {/* Sidebar */}
      <aside className="w-56 shrink-0 flex flex-col border-r border-zinc-800 bg-zinc-950">
        {/* Logo */}
        <div className="flex items-center gap-2.5 px-4 py-4 border-b border-zinc-800">
          <img src="/logo.png" alt="AlphaSignal" className="h-10 w-auto" />
        </div>

        {/* Nav */}
        <nav className="flex-1 py-3 px-2">
          <div className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest px-2 mb-2">Navigation</div>
          {NAV.map(({ id, label, icon: Icon, desc }) => {
            const active = tab === id
            return (
              <button
                key={id}
                onClick={() => setTab(id)}
                className={`w-full flex items-center gap-3 px-2.5 py-2.5 rounded text-left mb-0.5 group transition-colors ${
                  active
                    ? 'bg-zinc-800 text-zinc-50'
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900'
                }`}
              >
                <Icon size={15} className={active ? 'text-zinc-200' : 'text-zinc-600 group-hover:text-zinc-400'} />
                <div className="flex-1 min-w-0">
                  <div className={`text-xs font-semibold leading-none ${active ? 'text-zinc-50' : ''}`}>{label}</div>
                  <div className={`text-[10px] mt-0.5 truncate ${active ? 'text-zinc-400' : 'text-zinc-700'}`}>{desc}</div>
                </div>
                {active && <ChevronRight size={12} className="text-zinc-500 shrink-0" />}
              </button>
            )
          })}
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-zinc-800">
          <div className="text-[10px] text-zinc-600 leading-relaxed">
            <div className="text-zinc-700 uppercase tracking-widest font-semibold mb-1">Data Sources</div>
            <div>Powered by</div>
            <div className="text-zinc-500">Groq · SEC EDGAR</div>
          </div>
        </div>
      </aside>

      {/* Main */}
      <main className="flex-1 min-w-0 overflow-auto">
        {/* Top bar */}
        <div className="flex items-center gap-3 px-6 py-3.5 border-b border-zinc-800 bg-zinc-950 sticky top-0 z-10">
          <div className="flex items-center gap-2 text-xs text-zinc-500">
            <span className="font-semibold text-zinc-300">{tab === 'analyze' ? 'Analyze' : 'Evaluate'}</span>
          </div>
          <div className="ml-auto flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[11px] text-zinc-600">Live</span>
          </div>
        </div>

        <div className="px-6 py-6 max-w-5xl">
          {tab === 'analyze' ? <Analyze /> : <Evaluate />}
        </div>
      </main>
    </div>
  )
}
