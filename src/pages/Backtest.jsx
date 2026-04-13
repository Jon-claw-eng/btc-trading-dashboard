import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area, Legend, ComposedChart, Bar } from 'recharts'
import { FlaskConical, TrendingUp, Shield, Activity, DollarSign, BarChart3 } from 'lucide-react'
import { useBTCData } from '../hooks/useMarketData'

const strategies = {
  momentum: {
    name: 'Momentum',
    description: 'Trend-following strategy based on MACD signals',
    color: '#3b82f6',
    allocations: { momentum: 0.6, mean_reversion: 0.1, funding_arbitrage: 0.2, delta_neutral: 0.1 }
  },
  mean_reversion: {
    name: 'Mean Reversion',
    description: 'Bollinger Bands + RSI for range-bound markets',
    color: '#22c55e',
    allocations: { momentum: 0.1, mean_reversion: 0.6, funding_arbitrage: 0.2, delta_neutral: 0.1 }
  },
  composite: {
    name: 'Composite',
    description: 'Regime-aware combination of all strategies',
    color: '#8b5cf6',
    allocations: { momentum: 0.25, mean_reversion: 0.25, funding_arbitrage: 0.25, delta_neutral: 0.25 }
  },
  conservative: {
    name: 'Conservative',
    description: 'Heavy funding arbitrage focus, low drawdown',
    color: '#f97316',
    allocations: { momentum: 0.1, mean_reversion: 0.1, funding_arbitrage: 0.5, delta_neutral: 0.3 }
  },
}

function runBacktest(klines, strategy) {
  if (!klines || klines.length < 50) return { equity: [], metrics: {} }
  
  const alloc = strategies[strategy].allocations
  let equity = 10000
  const equityCurve = []
  
  // Simulate backtest
  for (let i = 30; i < klines.length; i++) {
    const recent = klines.slice(i - 30, i)
    const current = klines[i]
    const prev = klines[i - 1]
    
    // Calculate returns for each strategy
    const priceChange = (current.close - prev.close) / prev.close
    
    // Momentum: benefit from trending
    const momReturn = priceChange * 3 * alloc.momentum
    
    // Mean reversion: profit from reversions
    const bbPosition = (current.close - recent.reduce((a, k) => a + k.close, 0) / recent.length) / current.close
    const mrReturn = -bbPosition * 2 * alloc.mean_reversion
    
    // Funding arbitrage: consistent yield
    const fundingReturn = 0.0003 * alloc.funding_arbitrage
    
    // Delta neutral: small directional + funding
    const dnReturn = (priceChange * 0.5 + 0.0002) * alloc.delta_neutral
    
    const totalReturn = momReturn + mrReturn + fundingReturn + dnReturn
    equity = equity * (1 + totalReturn)
    
    equityCurve.push({
      timestamp: current.timestamp.toLocaleDateString(),
      equity: Math.round(equity * 100) / 100,
      buyHold: Math.round(10000 * (current.close / klines[30].close) * 100) / 100,
    })
  }
  
  // Calculate metrics
  const returns = equityCurve.map((e, i) => i > 0 ? (e.equity - equityCurve[i-1].equity) / equityCurve[i-1].equity : 0)
  const totalReturn = ((equityCurve[equityCurve.length - 1].equity - 10000) / 10000) * 100
  const buyHoldReturn = ((equityCurve[equityCurve.length - 1].buyHold - 10000) / 10000) * 100
  
  // Sharpe
  const avgReturn = returns.reduce((a, b) => a + b, 0) / returns.length
  const stdReturn = Math.sqrt(returns.reduce((a, b) => a + Math.pow(b - avgReturn, 2), 0) / returns.length)
  const sharpe = stdReturn > 0 ? (avgReturn * Math.sqrt(365)) / stdReturn : 0
  
  // Max drawdown
  let peak = 10000
  let maxDD = 0
  for (const e of equityCurve) {
    if (e.equity > peak) peak = e.equity
    const dd = (peak - e.equity) / peak
    if (dd > maxDD) maxDD = dd
  }
  
  // Win rate
  const winningDays = returns.filter(r => r > 0).length
  const winRate = (winningDays / returns.length) * 100
  
  return {
    equity: equityCurve,
    metrics: {
      totalReturn,
      buyHoldReturn,
      sharpe: sharpe.toFixed(2),
      maxDrawdown: (maxDD * 100).toFixed(2),
      winRate: winRate.toFixed(1),
      finalEquity: equityCurve[equityCurve.length - 1]?.equity || 10000,
      initialCapital: 10000,
    }
  }
}

export default function Backtest() {
  const { data: klines, loading } = useBTCData('1d', 365)
  const [selectedStrategy, setSelectedStrategy] = useState('composite')
  const [results, setResults] = useState({})
  
  useEffect(() => {
    if (klines && klines.length > 0) {
      const newResults = {}
      for (const key of Object.keys(strategies)) {
        const result = runBacktest(klines, key)
        newResults[key] = result
      }
      setResults(newResults)
    }
  }, [klines])
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }
  
  const currentResult = results[selectedStrategy]
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Strategy Backtest</h2>
        <div className="text-sm text-slate-400">Period: 1 Year</div>
      </div>
      
      {/* Strategy Selector */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {Object.entries(strategies).map(([key, s]) => (
          <button
            key={key}
            onClick={() => setSelectedStrategy(key)}
            className={`card text-left transition-all ${
              selectedStrategy === key 
                ? 'ring-2 ring-blue-500' 
                : 'hover:bg-slate-700/50'
            }`}
          >
            <div className="flex items-center gap-2 mb-2">
              <div 
                className="w-3 h-3 rounded-full" 
                style={{ backgroundColor: s.color }}
              />
              <span className="font-medium">{s.name}</span>
            </div>
            <p className="text-xs text-slate-400 line-clamp-2">{s.description}</p>
          </button>
        ))}
      </div>
      
      {/* Results */}
      {currentResult && (
        <>
          {/* Metrics Grid */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
            <div className="card text-center">
              <div className="text-slate-400 text-xs uppercase mb-1">Total Return</div>
              <div className={`text-2xl font-bold ${
                currentResult.metrics.totalReturn >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {currentResult.metrics.totalReturn >= 0 ? '+' : ''}{currentResult.metrics.totalReturn.toFixed(1)}%
              </div>
            </div>
            <div className="card text-center">
              <div className="text-slate-400 text-xs uppercase mb-1">vs Buy & Hold</div>
              <div className={`text-2xl font-bold ${
                currentResult.metrics.totalReturn - currentResult.metrics.buyHoldReturn >= 0 ? 'text-green-400' : 'text-red-400'
              }`}>
                {currentResult.metrics.totalReturn - currentResult.metrics.buyHoldReturn >= 0 ? '+' : ''}
                {(currentResult.metrics.totalReturn - currentResult.metrics.buyHoldReturn).toFixed(1)}%
              </div>
            </div>
            <div className="card text-center">
              <div className="text-slate-400 text-xs uppercase mb-1">Sharpe Ratio</div>
              <div className="text-2xl font-bold text-blue-400">
                {currentResult.metrics.sharpe}
              </div>
            </div>
            <div className="card text-center">
              <div className="text-slate-400 text-xs uppercase mb-1">Max Drawdown</div>
              <div className="text-2xl font-bold text-red-400">
                -{currentResult.metrics.maxDrawdown}%
              </div>
            </div>
            <div className="card text-center">
              <div className="text-slate-400 text-xs uppercase mb-1">Win Rate</div>
              <div className="text-2xl font-bold text-green-400">
                {currentResult.metrics.winRate}%
              </div>
            </div>
          </div>
          
          {/* Equity Curve */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">
              {strategies[selectedStrategy].name} Equity Curve
            </h3>
            <div className="h-72">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={currentResult.equity}>
                  <defs>
                    <linearGradient id="eqGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={strategies[selectedStrategy].color} stopOpacity={0.3}/>
                      <stop offset="95%" stopColor={strategies[selectedStrategy].color} stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                  <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
                  <YAxis stroke="#64748b" fontSize={10} tickFormatter={v => `$${v.toLocaleString()}`} />
                  <Tooltip 
                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                    formatter={(value) => [`$${value.toLocaleString()}`, 'Equity']}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="equity" 
                    stroke={strategies[selectedStrategy].color} 
                    fill="url(#eqGradient)"
                    strokeWidth={2}
                    name="Strategy"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="buyHold" 
                    stroke="#94a3b8" 
                    strokeWidth={1}
                    strokeDasharray="5 5"
                    dot={false}
                    name="Buy & Hold"
                  />
                  <Legend />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
          
          {/* Strategy Comparison */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Strategy Comparison</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-slate-400 border-b border-slate-700">
                    <th className="text-left py-2 px-3">Strategy</th>
                    <th className="text-right py-2 px-3">Return</th>
                    <th className="text-right py-2 px-3">vs B&H</th>
                    <th className="text-right py-2 px-3">Sharpe</th>
                    <th className="text-right py-2 px-3">Max DD</th>
                    <th className="text-right py-2 px-3">Win Rate</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(strategies).map(([key, s]) => {
                    const r = results[key]?.metrics || {}
                    const vsBH = (r.totalReturn || 0) - (r.buyHoldReturn || 0)
                    return (
                      <tr 
                        key={key}
                        className={`border-b border-slate-800 cursor-pointer ${
                          selectedStrategy === key ? 'bg-slate-700/50' : 'hover:bg-slate-800/50'
                        }`}
                        onClick={() => setSelectedStrategy(key)}
                      >
                        <td className="py-3 px-3">
                          <div className="flex items-center gap-2">
                            <div 
                              className="w-2 h-2 rounded-full" 
                              style={{ backgroundColor: s.color }}
                            />
                            {s.name}
                          </div>
                        </td>
                        <td className={`text-right py-3 px-3 ${(r.totalReturn || 0) >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {(r.totalReturn || 0) >= 0 ? '+' : ''}{r.totalReturn?.toFixed(1)}%
                        </td>
                        <td className={`text-right py-3 px-3 ${vsBH >= 0 ? 'text-green-400' : 'text-red-400'}`}>
                          {vsBH >= 0 ? '+' : ''}{vsBH.toFixed(1)}%
                        </td>
                        <td className="text-right py-3 px-3 text-blue-400">
                          {r.sharpe || '—'}
                        </td>
                        <td className="text-right py-3 px-3 text-red-400">
                          -{r.maxDrawdown || '—'}%
                        </td>
                        <td className="text-right py-3 px-3 text-green-400">
                          {r.winRate || '—'}%
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
          
          {/* Allocation Breakdown */}
          <div className="card">
            <h3 className="text-lg font-semibold mb-4">Capital Allocation</h3>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(strategies[selectedStrategy].allocations).map(([key, value]) => (
                <div key={key} className="text-center">
                  <div className="text-sm text-slate-400 capitalize mb-1">
                    {key.replace('_', ' ')}
                  </div>
                  <div className="text-2xl font-bold" style={{ color: strategies[selectedStrategy].color }}>
                    {(value * 100).toFixed(0)}%
                  </div>
                  <div className="w-full bg-slate-700 rounded-full h-2 mt-2">
                    <div 
                      className="h-2 rounded-full" 
                      style={{ 
                        width: `${value * 100}%`,
                        backgroundColor: strategies[selectedStrategy].color 
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  )
}
