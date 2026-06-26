import { useState } from 'react'
import { evaluateTicker } from '../api/client.tsx'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'
import { Loader2, CheckCircle, XCircle } from 'lucide-react'

export default function Evaluate() {
  const [ticker, setTicker] = useState('')
  const [result, setResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError]   = useState('')

  async function run() {
    if (!ticker) return
    setLoading(true)
    setError('')
    setResult(null)
    try {
      const res = await evaluateTicker(ticker.toUpperCase())
      setResult(res.data)
    } catch (e) {
      setError(e.response?.data?.detail || 'Something went wrong. Make sure you have ingested this ticker first.')
    }
    setLoading(false)
  }

  const chartData = result ? [
    { name: 'Accuracy', value: Math.round(result.accuracy * 100) },
    { name: 'F1 Score', value: Math.round(result.f1_score * 100) },
  ] : []

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-3xl font-bold mb-1">Model Evaluation</h1>
        <p className="text-gray-400">See how accurately AlphaSignal predicted past stock movements.</p>
      </div>

      <div className="flex gap-3">
        <input
          value={ticker}
          onChange={e => setTicker(e.target.value.toUpperCase())}
          onKeyDown={e => e.key === 'Enter' && run()}
          placeholder="Ticker (e.g. AAPL)"
          className="bg-gray-900 border border-gray-700 rounded-lg px-4 py-3 w-48 text-white placeholder-gray-500 focus:outline-none focus:border-emerald-500 font-mono text-lg"
        />
        <button
          onClick={run}
          disabled={loading || !ticker}
          className="bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-black font-semibold px-6 py-3 rounded-lg transition-colors flex items-center gap-2"
        >
          {loading ? <Loader2 size={18} className="animate-spin" /> : null}
          {loading ? 'Evaluating...' : 'Evaluate'}
        </button>
      </div>

      {error && (
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-4 text-red-400 text-sm">{error}</div>
      )}

      {result && (
        <div className="space-y-6">
          {/* Metrics */}
          <div className="grid grid-cols-3 gap-4">
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
              <div className="text-gray-400 text-sm mb-1">Accuracy</div>
              <div className="text-4xl font-bold text-emerald-400">{Math.round(result.accuracy * 100)}%</div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
              <div className="text-gray-400 text-sm mb-1">F1 Score</div>
              <div className="text-4xl font-bold text-blue-400">{Math.round(result.f1_score * 100)}%</div>
            </div>
            <div className="bg-gray-900 border border-gray-800 rounded-xl p-5 text-center">
              <div className="text-gray-400 text-sm mb-1">Calls Evaluated</div>
              <div className="text-4xl font-bold text-white">{result.total_calls}</div>
            </div>
          </div>

          {/* Chart */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl p-5">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider mb-4">Performance Metrics</h3>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={chartData} barSize={60}>
                <XAxis dataKey="name" stroke="#6b7280" />
                <YAxis domain={[0, 100]} stroke="#6b7280" tickFormatter={v => `${v}%`} />
                <Tooltip formatter={v => `${v}%`} contentStyle={{ background: '#111827', border: '1px solid #374151' }} />
                <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                  <Cell fill="#10b981" />
                  <Cell fill="#3b82f6" />
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Results table */}
          <div className="bg-gray-900 border border-gray-800 rounded-xl overflow-hidden">
            <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wider p-5 pb-3">Prediction History</h3>
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-800 text-gray-500 text-left">
                  <th className="px-5 py-2">Date</th>
                  <th className="px-5 py-2">Predicted</th>
                  <th className="px-5 py-2">Actual</th>
                  <th className="px-5 py-2">Price Change</th>
                  <th className="px-5 py-2">Result</th>
                </tr>
              </thead>
              <tbody>
                {result.results.map((r, i) => (
                  <tr key={i} className="border-b border-gray-800/50 hover:bg-gray-800/30">
                    <td className="px-5 py-3 text-gray-300 font-mono">{r.call_date}</td>
                    <td className="px-5 py-3">
                      <span className={`font-semibold ${r.predicted_signal === 'UP' ? 'text-emerald-400' : r.predicted_signal === 'DOWN' ? 'text-red-400' : 'text-yellow-400'}`}>
                        {r.predicted_signal}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`font-semibold ${r.actual_movement === 'UP' ? 'text-emerald-400' : r.actual_movement === 'DOWN' ? 'text-red-400' : 'text-yellow-400'}`}>
                        {r.actual_movement}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={r.price_change_pct > 0 ? 'text-emerald-400' : r.price_change_pct < 0 ? 'text-red-400' : 'text-gray-400'}>
                        {r.price_change_pct > 0 ? '+' : ''}{r.price_change_pct}%
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      {r.correct
                        ? <CheckCircle size={18} className="text-emerald-400" />
                        : <XCircle size={18} className="text-red-400" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}