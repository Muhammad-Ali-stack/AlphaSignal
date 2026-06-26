import { useState, useRef, useEffect } from 'react'
import { ingestTicker, analyzeTicker } from '../api/client'
import { TrendingUp, TrendingDown, Minus, Loader2, AlertCircle, Search, Cpu, ChevronDown, X } from 'lucide-react'

const TOP_COMPANIES = [
  { ticker: 'AAPL',  name: 'Apple Inc.' },
  { ticker: 'AMZN',  name: 'Amazon.com Inc.' },
  { ticker: 'AMD',   name: 'Advanced Micro Devices Inc.' },
  { ticker: 'BA',    name: 'Boeing Company' },
  { ticker: 'BAC',   name: 'Bank of America Corporation' },
  { ticker: 'BRKB',  name: 'Berkshire Hathaway Inc.' },
  { ticker: 'C',     name: 'Citigroup Inc.' },
  { ticker: 'CAT',   name: 'Caterpillar Inc.' },
  { ticker: 'CHTR',  name: 'Charter Communications Inc.' },
  { ticker: 'CRM',   name: 'Salesforce Inc.' },
  { ticker: 'COST',  name: 'Costco Wholesale Corporation' },
  { ticker: 'CVX',   name: 'Chevron Corporation' },
  { ticker: 'DIS',   name: 'The Walt Disney Company' },
  { ticker: 'F',     name: 'Ford Motor Company' },
  { ticker: 'GM',    name: 'General Motors Company' },
  { ticker: 'GOOG',  name: 'Alphabet Inc. (Google)' },
  { ticker: 'GS',    name: 'Goldman Sachs Group Inc.' },
  { ticker: 'HD',    name: 'Home Depot Inc.' },
  { ticker: 'HON',   name: 'Honeywell International Inc.' },
  { ticker: 'INTC',  name: 'Intel Corporation' },
  { ticker: 'JNJ',   name: 'Johnson & Johnson' },
  { ticker: 'JPM',   name: 'JPMorgan Chase & Co.' },
  { ticker: 'KO',    name: 'Coca-Cola Company' },
  { ticker: 'LLY',   name: 'Eli Lilly and Company' },
  { ticker: 'LMT',   name: 'Lockheed Martin Corporation' },
  { ticker: 'MA',    name: 'Mastercard Incorporated' },
  { ticker: 'MCD',   name: "McDonald's Corporation" },
  { ticker: 'META',  name: 'Meta Platforms Inc.' },
  { ticker: 'MRK',   name: 'Merck & Co. Inc.' },
  { ticker: 'MSFT',  name: 'Microsoft Corporation' },
  { ticker: 'NFLX',  name: 'Netflix Inc.' },
  { ticker: 'NKE',   name: 'Nike Inc.' },
  { ticker: 'NVDA',  name: 'NVIDIA Corporation' },
  { ticker: 'ORCL',  name: 'Oracle Corporation' },
  { ticker: 'PEP',   name: 'PepsiCo Inc.' },
  { ticker: 'PFE',   name: 'Pfizer Inc.' },
  { ticker: 'PG',    name: 'Procter & Gamble Company' },
  { ticker: 'PLTR',  name: 'Palantir Technologies Inc.' },
  { ticker: 'PYPL',  name: 'PayPal Holdings Inc.' },
  { ticker: 'QCOM',  name: 'Qualcomm Incorporated' },
  { ticker: 'SBUX',  name: 'Starbucks Corporation' },
  { ticker: 'SPY',   name: 'SPDR S&P 500 ETF Trust' },
  { ticker: 'T',     name: 'AT&T Inc.' },
  { ticker: 'TGT',   name: 'Target Corporation' },
  { ticker: 'TSLA',  name: 'Tesla Inc.' },
  { ticker: 'TSM',   name: 'Taiwan Semiconductor Manufacturing' },
  { ticker: 'UNH',   name: 'UnitedHealth Group Incorporated' },
  { ticker: 'V',     name: 'Visa Inc.' },
  { ticker: 'VZ',    name: 'Verizon Communications Inc.' },
  { ticker: 'WMT',   name: 'Walmart Inc.' },
  { ticker: 'XOM',   name: 'ExxonMobil Corporation' },
]

const SIGNAL_CONFIG: Record<string, { bar: string; badge: string; badgeText: string; icon: any; label: string; borderColor: string; dimText: string }> = {
  UP:      { bar: 'bg-emerald-500', badge: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20', badgeText: 'BULLISH', icon: TrendingUp,   label: 'Bullish',  borderColor: 'border-emerald-500/20', dimText: 'text-emerald-400' },
  DOWN:    { bar: 'bg-red-500',     badge: 'bg-red-500/10 text-red-400 border-red-500/20',             badgeText: 'BEARISH', icon: TrendingDown, label: 'Bearish',  borderColor: 'border-red-500/20',     dimText: 'text-red-400'     },
  NEUTRAL: { bar: 'bg-amber-500',   badge: 'bg-amber-500/10 text-amber-400 border-amber-500/20',       badgeText: 'NEUTRAL', icon: Minus,        label: 'Neutral',  borderColor: 'border-amber-500/20',   dimText: 'text-amber-400'   },
}

function SectionLabel({ children }: { children: React.ReactNode }) {
  return <div className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest mb-2">{children}</div>
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return <div className={`bg-zinc-900 border border-zinc-800 rounded-lg ${className}`}>{children}</div>
}

function CompanyPicker({ onSelect }: { onSelect: (ticker: string, name: string) => void }) {
  const [open, setOpen]       = useState(false)
  const [query, setQuery]     = useState('')
  const [selected, setSelected] = useState<{ ticker: string; name: string } | null>(null)
  const ref = useRef<HTMLDivElement>(null)

  const filtered = query.trim()
    ? TOP_COMPANIES.filter(c =>
        c.name.toLowerCase().includes(query.toLowerCase()) ||
        c.ticker.toLowerCase().includes(query.toLowerCase())
      )
    : TOP_COMPANIES

  useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', handleClick)
    return () => document.removeEventListener('mousedown', handleClick)
  }, [])

  function pick(c: { ticker: string; name: string }) {
    setSelected(c)
    setQuery('')
    setOpen(false)
    onSelect(c.ticker, c.name)
  }

  function clear() {
    setSelected(null)
    setQuery('')
    onSelect('', '')
  }

  return (
    <div ref={ref} className="relative">
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        className="flex items-center gap-2 w-full bg-zinc-900 border border-zinc-700 hover:border-zinc-500 rounded px-3 py-2 text-sm text-left transition-colors"
      >
        {selected ? (
          <>
            <span className="font-mono font-bold text-zinc-50 tracking-widest text-xs">{selected.ticker}</span>
            <span className="text-zinc-400 text-xs truncate flex-1">{selected.name}</span>
            <X
              size={12}
              className="text-zinc-600 hover:text-zinc-300 shrink-0"
              onClick={e => { e.stopPropagation(); clear() }}
            />
          </>
        ) : (
          <>
            <Search size={13} className="text-zinc-600 shrink-0" />
            <span className="text-zinc-600 flex-1 text-xs">Search company or ticker…</span>
            <ChevronDown size={13} className={`text-zinc-600 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`} />
          </>
        )}
      </button>

      {open && (
        <div className="absolute top-full left-0 right-0 mt-1 bg-zinc-900 border border-zinc-700 rounded-lg shadow-2xl shadow-black/60 z-50 overflow-hidden">
          {/* Search input */}
          <div className="px-3 py-2 border-b border-zinc-800">
            <div className="flex items-center gap-2">
              <Search size={12} className="text-zinc-600 shrink-0" />
              <input
                autoFocus
                value={query}
                onChange={e => setQuery(e.target.value)}
                placeholder="Filter companies…"
                className="bg-transparent text-zinc-200 text-xs placeholder-zinc-600 flex-1 outline-none"
              />
              {query && (
                <X size={11} className="text-zinc-600 cursor-pointer hover:text-zinc-300" onClick={() => setQuery('')} />
              )}
            </div>
          </div>
          {/* List */}
          <div className="overflow-y-auto max-h-64">
            {filtered.length === 0 ? (
              <div className="px-4 py-3 text-xs text-zinc-600">No results found</div>
            ) : (
              filtered.map(c => (
                <button
                  key={c.ticker}
                  type="button"
                  onClick={() => pick(c)}
                  className="w-full flex items-center gap-3 px-3 py-2 hover:bg-zinc-800 transition-colors text-left group"
                >
                  <span className="font-mono font-bold text-[11px] text-emerald-400 w-12 shrink-0 tracking-wider">{c.ticker}</span>
                  <span className="text-zinc-400 text-xs group-hover:text-zinc-200 transition-colors truncate">{c.name}</span>
                </button>
              ))
            )}
          </div>
          <div className="px-3 py-2 border-t border-zinc-800 text-[10px] text-zinc-700">
            {filtered.length} of {TOP_COMPANIES.length} companies
          </div>
        </div>
      )}
    </div>
  )
}

export default function Analyze() {
  const [ticker, setTicker]   = useState('')
  const [company, setCompany] = useState('')
  const [result, setResult]   = useState<any>(null)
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
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Something went wrong')
      setStatus('')
    }
    setLoading(false)
  }

  function handleSelect(t: string, n: string) {
    setTicker(t)
    setCompany(n)
    setResult(null)
    setError('')
  }

  const cfg = result ? SIGNAL_CONFIG[result.signal] : null
  const Icon = cfg?.icon

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="pb-4 border-b border-zinc-800">
        <h1 className="text-lg font-bold text-zinc-50 tracking-tight">Earnings Call Analysis</h1>
        <p className="text-zinc-500 text-xs mt-1">Query SEC EDGAR filings and generate AI-driven market signals for any US-listed equity.</p>
      </div>

      {/* Company picker */}
      <div>
        <SectionLabel>Select a Company</SectionLabel>
        <CompanyPicker onSelect={handleSelect} />
        <p className="text-[10px] text-zinc-700 mt-1.5">Top 50 US-listed companies · or enter a custom ticker below</p>
      </div>

      {/* Divider */}
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-zinc-800" />
        <span className="text-[10px] text-zinc-700 uppercase tracking-widest">or enter manually</span>
        <div className="flex-1 h-px bg-zinc-800" />
      </div>

      {/* Manual search bar */}
      <div>
        <SectionLabel>Custom Ticker Lookup</SectionLabel>
        <div className="flex gap-2">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
            <input
              value={ticker}
              onChange={e => setTicker(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && run()}
              placeholder="AAPL"
              maxLength={8}
              className="bg-zinc-900 border border-zinc-700 rounded pl-8 pr-3 py-2 w-32 text-zinc-50 placeholder-zinc-600 focus:border-zinc-500 transition-colors font-mono text-sm font-semibold tracking-widest"
            />
          </div>
          <input
            value={company}
            onChange={e => setCompany(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && run()}
            placeholder="Company name (optional)"
            className="bg-zinc-900 border border-zinc-700 rounded px-3 py-2 flex-1 text-zinc-300 placeholder-zinc-600 focus:border-zinc-500 transition-colors text-sm"
          />
          <button
            onClick={run}
            disabled={loading || !ticker}
            className="flex items-center gap-2 bg-zinc-100 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-semibold px-4 py-2 rounded text-sm transition-colors"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <Search size={14} />}
            {loading ? 'Analyzing…' : 'Analyze'}
          </button>
        </div>
      </div>

      {/* Status */}
      {status && (
        <div className="flex items-center gap-2.5 text-zinc-500 text-xs">
          <Loader2 size={13} className="animate-spin text-zinc-400" />
          <span>{status}</span>
        </div>
      )}

      {/* Error */}
      {error && (
        <div className="flex items-start gap-3 bg-red-500/5 border border-red-500/20 rounded-lg px-4 py-3">
          <AlertCircle size={14} className="text-red-400 mt-0.5 shrink-0" />
          <span className="text-red-400 text-xs">{error}</span>
        </div>
      )}

      {/* Result */}
      {result && cfg && Icon && (
        <div className="space-y-3">
          {/* Signal card */}
          <Card className={`border ${cfg.borderColor}`}>
            <div className="px-5 py-4">
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2 mb-3">
                    <span className="font-mono text-xs font-bold text-zinc-50 tracking-widest">{result.ticker}</span>
                    <span className="text-zinc-700">·</span>
                    <span className="text-xs text-zinc-500 font-mono">{result.call_date}</span>
                    <span className={`inline-flex items-center gap-1 border rounded px-2 py-0.5 text-[10px] font-bold tracking-widest font-mono ${cfg.badge}`}>
                      <Icon size={10} />
                      {cfg.badgeText}
                    </span>
                  </div>
                  <div className={`text-3xl font-bold tracking-tight flex items-center gap-2 ${cfg.dimText}`}>
                    <Icon size={28} strokeWidth={2} />
                    {cfg.label}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-[10px] text-zinc-600 uppercase tracking-widest mb-1">Confidence</div>
                  <div className={`text-3xl font-bold font-mono tracking-tight ${cfg.dimText}`}>
                    {Math.round(result.confidence * 100)}<span className="text-lg">%</span>
                  </div>
                </div>
              </div>

              <div className="mt-4">
                <div className="flex justify-between text-[10px] text-zinc-600 mb-1.5">
                  <span>SIGNAL CONFIDENCE</span>
                  <span className="font-mono">{Math.round(result.confidence * 100)}%</span>
                </div>
                <div className="h-1 bg-zinc-800 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${cfg.bar} transition-all duration-700`}
                    style={{ width: `${result.confidence * 100}%` }}
                  />
                </div>
              </div>
            </div>
          </Card>

          {/* Summary */}
          <Card>
            <div className="px-5 py-4">
              <SectionLabel>Executive Summary</SectionLabel>
              <p className="text-zinc-300 text-sm leading-relaxed">{result.summary}</p>
            </div>
          </Card>

          {/* Reasoning */}
          <Card>
            <div className="px-5 py-4">
              <div className="flex items-center gap-2 mb-2">
                <Cpu size={11} className="text-zinc-600" />
                <SectionLabel>AI Reasoning</SectionLabel>
              </div>
              <p className="text-zinc-300 text-sm leading-relaxed">{result.reasoning}</p>
            </div>
          </Card>

          {/* Key phrases */}
          {result.key_phrases?.length > 0 && (
            <Card>
              <div className="px-5 py-4">
                <SectionLabel>Key Phrases</SectionLabel>
                <div className="flex flex-wrap gap-1.5">
                  {result.key_phrases.map((p: string, i: number) => (
                    <span key={i} className="bg-zinc-800 border border-zinc-700 text-zinc-400 px-2.5 py-1 rounded text-xs font-mono">
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          )}

          <div className="flex items-center justify-end gap-1.5 text-[10px] text-zinc-700">
            <Cpu size={10} />
            <span className="font-mono">{result.model_used}</span>
          </div>
        </div>
      )}
    </div>
  )
}
