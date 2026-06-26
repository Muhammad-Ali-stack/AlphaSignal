import { useState } from 'react'
import Analyze from './pages/Analyze'
import Evaluate from './pages/Evaluate'
import { BarChart2, Search } from 'lucide-react'

export default function App() {
  const [tab, setTab] = useState('analyze')

  return (
    <div className="min-h-screen bg-gray-950 text-white">
      {/* Header */}
      <header className="border-b border-gray-800 px-6 py-4 flex items-center gap-3">
        <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center font-bold text-black text-sm">A</div>
        <span className="text-xl font-bold tracking-tight">AlphaSignal</span>
        <span className="text-gray-500 text-sm ml-1">— AI Earnings Analysis</span>
        <nav className="ml-auto flex gap-1">
          <button
            onClick={() => setTab('analyze')}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${tab === 'analyze' ? 'bg-emerald-500 text-black' : 'text-gray-400 hover:text-white'}`}
          >
            <Search size={15} /> Analyze
          </button>
          <button
            onClick={() => setTab('evaluate')}
            className={`px-4 py-2 rounded-lg text-sm font-medium flex items-center gap-2 transition-colors ${tab === 'evaluate' ? 'bg-emerald-500 text-black' : 'text-gray-400 hover:text-white'}`}
          >
            <BarChart2 size={15} /> Evaluate
          </button>
        </nav>
      </header>

      {/* Page */}
      <main className="max-w-4xl mx-auto px-6 py-10">
        {tab === 'analyze' ? <Analyze /> : <Evaluate />}
      </main>
    </div>
  )
}