import { useState } from 'react'
import { ingestTicker, analyzeTicker } from '../api/client.tsx'
import { TrendingUp, TrendingDown, Minus, Loader2 } from 'lucide-react'

const SIGNAL_CONFIG = {
  UP:      { color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/30', icon: TrendingUp,   label: 'Bullish' },
  DOWN:    { color: 'text-red-400',     bg: 'bg-red-500/10 border-red-500/30',         icon: TrendingDown, label: 'Bearish' },
  NEUTRAL: { color: 'text-yellow-400',  bg: 'bg-yellow-500/10 border-yellow-500/30',   icon: Minus,        label: 'Neutral' },
}

export default function Analyze() {
  const [ticker, setTicker]   = useState('')
  const [company, setCompany] = useState('')
  const [result, setResult]   = useState(null)
  const [loading, setLoading] = useState(false)
  const [status, setStatus]   = useState('')
  const [error, setError]     = useState('')

  async function run() {
    if (!ticker) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      setStatus('Fetching earnings calls from SEC EDGAR...')
      await ingestTicker(ticker.toUpperCase(), company || ticker.toUpperCase(), 2)
      setStatus('Running AI analysis...')
      const res = await analyzeTicker(ticker.toUpperCase())
      setResult(res.data)
      setStatus('')
    } catch (e) {
      setError(e.response?.data?.detail || 'Something went wrong')
      setStatus('')
    }
    setLoading(false)
  }

  const cfg = result ? SIGNAL_CONFIG[result.signal] : null
  const Icon = cfg?.icon

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-1">Earnings Call Analysis</h1>
        <p className="text-gray-400">Enter a US stock ticker to analyze its latest earnings call.</p>
      </div>

      {/* Input */}
      <div className="flex gap-3">
        <input
          value={ticker}
          onChange={e => setTicker(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && run()}
          placeholder="Ticker (e.g. AAPL)"
          className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 w-40 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono text-lg"
        />
        <input
          value={company}
          onChange={e => setCompany(e.target.value)}
          placeholder="Company name (optional)"
          className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 flex-1 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500"
        />
        <button
          onClick={run}
          disabled={loading || !ticker}
          className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-semibold px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : null}
          {loading ? 'Analyzing...' : 'Analyze'}
        </button>
      </div>

      {/* Status */}
      {status && (
        <div className="flex items-center gap-3 text-gray-400 text-sm">
          <Loader2 size={16} className="animate-spin text-emerald-500" />
          {status}
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 text-sm">{error}</div>
      )}

      {/* Result */}
      {result && cfg && (
        <div className="space-y-4">
          {/* Signal card */}
          <div className={`border rounded-xl p-6 ${cfg.bg}`}>
            <div className="flex items-center justify-between mb-4">
              <div>
                <div className="text-gray-400 text-sm mb-1">{result.ticker} · {result.call_date}</div>
                <div className={`text-4xl font-bold ${cfg.color} flex items-center gap-3`}>
                  <Icon size={36} />
                  {cfg.label}
                </div>
              </div>
              <div className="text-right">
                <div className="text-gray-400 text-sm mb-1">Confidence</div>
                <div className={`text-3xl font-bold ${cfg.color}`}>
                  {Math.round(result.confidence * 100)}%
                </div>
              </div>
            </div>
            {/* Confidence bar */}
            <div className="h-2 bg-gray-800 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${result.signal === 'UP' ? 'bg-emerald-500' : result.signal === 'DOWN' ? 'bg-red-500' : 'bg-yellow-500'}`}
                style={{ width: `${result.confidence * 100}%` }}
              />
            </div>
          </div>

          {/* Summary */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">Summary</h3>
            <p className="text-gray-200 leading-relaxed">{result.summary}</p>
          </div>

          {/* Reasoning */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-2">AI Reasoning</h3>
            <p className="text-gray-200 leading-relaxed">{result.reasoning}</p>
          </div>

          {/* Key phrases */}
          {result.key_phrases?.length > 0 && (
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
              <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-3">Key Phrases</h3>
              <div className="flex flex-wrap gap-2">
                {result.key_phrases.map((p, i) => (
                  <span key={i} className="bg-gray-800 text-gray-300 px-3 py-1 rounded-full text-sm">{p}</span>
                ))}
              </div>
            </div>
          )}

          {/* Model */}
          <div className="text-gray-600 text-xs text-right">Model: {result.model_used}</div>
        </div>
      )}
    </div>
  )
}