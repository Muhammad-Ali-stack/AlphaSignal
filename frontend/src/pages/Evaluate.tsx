import { useState } from 'react'
import { evaluateTicker, ingestTicker } from '../api/client'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell, ReferenceLine } from 'recharts'
import { Loader2, CheckCircle, XCircle, Download, BarChart2, AlertCircle, Search } from 'lucide-react'

function SectionLabel({ children }: { children: React.ReactNode }) {
  return (
    <div className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest mb-2">{children}</div>
  )
}

function Card({ children, className = '' }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`bg-zinc-900 border border-zinc-800 rounded-lg ${className}`}>
      {children}
    </div>
  )
}

function MetricCard({ label, value, sub, color = 'text-zinc-50' }: { label: string; value: string; sub?: string; color?: string }) {
  return (
    <Card>
      <div className="px-5 py-4">
        <div className="text-[10px] font-semibold text-zinc-600 uppercase tracking-widest mb-2">{label}</div>
        <div className={`text-3xl font-bold font-mono tracking-tight ${color}`}>{value}</div>
        {sub && <div className="text-xs text-zinc-600 mt-1">{sub}</div>}
      </div>
    </Card>
  )
}

const SignalBadge = ({ signal }: { signal: string }) => {
  const cls: Record<string, string> = {
    UP:      'text-emerald-400 bg-emerald-500/10 border-emerald-500/20',
    DOWN:    'text-red-400 bg-red-500/10 border-red-500/20',
    NEUTRAL: 'text-amber-400 bg-amber-500/10 border-amber-500/20',
  }
  return (
    <span className={`inline-block border rounded px-1.5 py-0.5 text-[10px] font-mono font-bold tracking-widest ${cls[signal] ?? 'text-zinc-400'}`}>
      {signal}
    </span>
  )
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-zinc-900 border border-zinc-700 rounded px-3 py-2">
        <div className="text-[10px] text-zinc-500 uppercase tracking-widest mb-1">{label}</div>
        <div className="text-lg font-bold font-mono text-zinc-50">{payload[0].value}%</div>
      </div>
    )
  }
  return null
}

export default function Evaluate() {
  const [ticker, setTicker]   = useState('')
  const [result, setResult]   = useState<any>(null)
  const [loading, setLoading] = useState(false)
  const [ingesting, setIngesting] = useState(false)
  const [error, setError]     = useState('')
  const [status, setStatus]   = useState('')

  async function handleIngest() {
    if (!ticker) return
    setIngesting(true)
    setError('')
    setStatus('Fetching earnings calls from SEC EDGAR...')
    try {
      await ingestTicker(ticker.toUpperCase(), ticker.toUpperCase(), 4)
      setStatus('Ingested. Running evaluation...')
      await handleEvaluate()
    } catch (e: any) {
      setError(e.response?.data?.detail || 'Ingest failed')
      setStatus('')
    }
    setIngesting(false)
  }

  async function handleEvaluate() {
    if (!ticker) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await evaluateTicker(ticker.toUpperCase())
      setResult(res.data)
      setStatus('')
    } catch (e: any) {
      const msg = e.response?.data?.detail || ''
      if (msg.includes('No data')) {
        setError('No data found — click "Ingest & Evaluate" to fetch data first.')
      } else {
        setError(msg || 'Something went wrong.')
      }
      setStatus('')
    }
    setLoading(false)
  }

  const chartData = result ? [
    { name: 'Accuracy', value: Math.round(result.accuracy * 100), fill: '#22c55e' },
    { name: 'F1 Score', value: Math.round(result.f1_score * 100), fill: '#3b82f6' },
  ] : []

  return (
    <div className="space-y-6">
      {/* Page header */}
      <div className="pb-4 border-b border-zinc-800">
        <h1 className="text-lg font-bold text-zinc-50 tracking-tight">Model Evaluation</h1>
        <p className="text-zinc-500 text-xs mt-1">Backtest AlphaSignal predictions against verified historical price movements.</p>
      </div>

      {/* Controls */}
      <div>
        <SectionLabel>Security Lookup</SectionLabel>
        <div className="flex gap-2 flex-wrap">
          <div className="relative">
            <Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-zinc-600" />
            <input
              value={ticker}
              onChange={e => setTicker(e.target.value.toUpperCase())}
              onKeyDown={e => e.key === 'Enter' && handleEvaluate()}
              placeholder="NVDA"
              maxLength={8}
              className="bg-zinc-900 border border-zinc-700 rounded pl-8 pr-3 py-2 w-32 text-zinc-50 placeholder-zinc-600 focus:border-zinc-500 transition-colors font-mono text-sm font-semibold tracking-widest"
            />
          </div>
          <button
            onClick={handleIngest}
            disabled={ingesting || loading || !ticker}
            className="flex items-center gap-2 bg-zinc-800 hover:bg-zinc-700 disabled:opacity-40 disabled:cursor-not-allowed border border-zinc-700 text-zinc-200 font-semibold px-4 py-2 rounded text-sm transition-colors"
          >
            {ingesting ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}
            {ingesting ? 'Ingesting…' : 'Ingest & Evaluate'}
          </button>
          <button
            onClick={handleEvaluate}
            disabled={loading || ingesting || !ticker}
            className="flex items-center gap-2 bg-zinc-100 hover:bg-white disabled:opacity-40 disabled:cursor-not-allowed text-zinc-950 font-semibold px-4 py-2 rounded text-sm transition-colors"
          >
            {loading ? <Loader2 size={14} className="animate-spin" /> : <BarChart2 size={14} />}
            {loading ? 'Evaluating…' : 'Evaluate Only'}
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

      {/* Results */}
      {result && (
        <div className="space-y-4">
          {/* Metric cards */}
          <div className="grid grid-cols-3 gap-3">
            <MetricCard
              label="Accuracy"
              value={`${Math.round(result.accuracy * 100)}%`}
              sub="Directional accuracy"
              color="text-emerald-400"
            />
            <MetricCard
              label="F1 Score"
              value={`${Math.round(result.f1_score * 100)}%`}
              sub="Weighted F1"
              color="text-blue-400"
            />
            <MetricCard
              label="Calls Evaluated"
              value={String(result.total_calls)}
              sub="Total samples"
            />
          </div>

          {/* Chart */}
          <Card>
            <div className="px-5 py-4">
              <SectionLabel>Performance Metrics</SectionLabel>
              <ResponsiveContainer width="100%" height={180}>
                <BarChart data={chartData} barSize={48} margin={{ top: 4, right: 4, bottom: 0, left: -16 }}>
                  <XAxis
                    dataKey="name"
                    tick={{ fill: '#52525b', fontSize: 11, fontFamily: 'monospace' }}
                    axisLine={{ stroke: '#3f3f46' }}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{ fill: '#52525b', fontSize: 10, fontFamily: 'monospace' }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v: number) => `${v}%`}
                  />
                  <Tooltip content={<CustomTooltip />} cursor={{ fill: '#27272a' }} />
                  <ReferenceLine y={50} stroke="#3f3f46" strokeDasharray="3 3" />
                  <Bar dataKey="value" radius={[3, 3, 0, 0]}>
                    {chartData.map((entry, i) => (
                      <Cell key={i} fill={entry.fill} opacity={0.9} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>

          {/* Prediction history table */}
          <Card>
            <div className="px-5 py-4 border-b border-zinc-800">
              <SectionLabel>Prediction History</SectionLabel>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead>
                  <tr className="border-b border-zinc-800">
                    <th className="px-5 py-2.5 text-left text-[10px] font-semibold text-zinc-600 uppercase tracking-widest font-mono">Date</th>
                    <th className="px-5 py-2.5 text-left text-[10px] font-semibold text-zinc-600 uppercase tracking-widest">Predicted</th>
                    <th className="px-5 py-2.5 text-left text-[10px] font-semibold text-zinc-600 uppercase tracking-widest">Actual</th>
                    <th className="px-5 py-2.5 text-right text-[10px] font-semibold text-zinc-600 uppercase tracking-widest font-mono">Price Δ%</th>
                    <th className="px-5 py-2.5 text-center text-[10px] font-semibold text-zinc-600 uppercase tracking-widest">Result</th>
                  </tr>
                </thead>
                <tbody>
                  {result.results.map((r: any, i: number) => (
                    <tr
                      key={i}
                      className="border-b border-zinc-800/50 hover:bg-zinc-800/30 transition-colors"
                    >
                      <td className="px-5 py-3 text-zinc-400 font-mono">{r.call_date}</td>
                      <td className="px-5 py-3">
                        <SignalBadge signal={r.predicted_signal} />
                      </td>
                      <td className="px-5 py-3">
                        <SignalBadge signal={r.actual_movement} />
                      </td>
                      <td className="px-5 py-3 text-right font-mono font-semibold">
                        <span className={
                          r.price_change_pct > 0
                            ? 'text-emerald-400'
                            : r.price_change_pct < 0
                            ? 'text-red-400'
                            : 'text-zinc-500'
                        }>
                          {r.price_change_pct > 0 ? '+' : ''}{r.price_change_pct}%
                        </span>
                      </td>
                      <td className="px-5 py-3 text-center">
                        {r.correct
                          ? <CheckCircle size={14} className="text-emerald-400 inline" />
                          : <XCircle size={14} className="text-red-400 inline" />
                        }
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>
      )}
    </div>
  )
}
