import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ComposedChart, Bar } from 'recharts'
import { Activity, ArrowUp, ArrowDown, Minus, Clock, TrendingUp, TrendingDown } from 'lucide-react'
import { useBTCData, useBTCTicker } from '../hooks/useMarketData'
import { fetchBTCTicker } from '../api/btc'

function generateSignals(klines) {
  if (!klines || klines.length < 50) return []
  
  const signals = []
  let position = 0 // 0 = flat, 1 = long, -1 = short
  
  for (let i = 20; i < klines.length; i++) {
    const slice = klines.slice(i - 20, i)
    const recent = klines[i]
    
    // Simple signal logic
    const priceChange = recent.close - klines[i-1].close
    const volatility = slice.reduce((acc, k) => acc + Math.abs(k.close - klines[i-1].close), 0) / 20
    const zscore = priceChange / (volatility || 1)
    
    let signal = 0
    let reason = ''
    
    if (zscore > 1.5 && position !== 1) {
      signal = 1
      reason = 'Momentum breakout'
      position = 1
    } else if (zscore < -1.5 && position !== -1) {
      signal = -1
      reason = 'Momentum breakdown'
      position = -1
    } else if (Math.abs(zscore) < 0.3 && position !== 0) {
      signal = 0
      reason = 'Mean reversion signal'
      position = 0
    }
    
    if (signal !== 0) {
      signals.push({
        timestamp: recent.timestamp,
        time: recent.timestamp.toLocaleTimeString(),
        signal,
        price: recent.close,
        strength: Math.min(Math.abs(zscore) / 3, 1),
        reason,
        rsi: 50 + zscore * 10,
        macd: priceChange * 100,
      })
    }
  }
  
  return signals
}

export default function Signals() {
  const { data: klines, loading } = useBTCData('1h', 168)
  const { ticker } = useBTCTicker()
  const [liveTicker, setLiveTicker] = useState(null)
  const [latestSignal, setLatestSignal] = useState(null)
  
  useEffect(() => {
    if (klines && klines.length > 0) {
      const signals = generateSignals(klines)
      if (signals.length > 0) {
        setLatestSignal(signals[signals.length - 1])
      }
    }
  }, [klines])
  
  // Fetch live ticker every 10 seconds
  useEffect(() => {
    const fetchLive = async () => {
      const t = await fetchBTCTicker()
      setLiveTicker(t)
    }
    fetchLive()
    const interval = setInterval(fetchLive, 10000)
    return () => clearInterval(interval)
  }, [])
  
  const signals = generateSignals(klines)
  const priceData = klines.map(k => ({
    timestamp: k.timestamp.toLocaleTimeString('en-US', { hour: '2-digit' }),
    price: k.close,
    volume: k.volume,
  }))
  
  // Entry/exit markers
  const entryPoints = signals.filter(s => s.signal === 1).map(s => ({ ...s, type: 'entry' }))
  const exitPoints = signals.filter(s => s.signal === -1 || (s.signal === 0 && s.reason === 'Mean reversion signal')).map(s => ({ ...s, type: 'exit' }))
  
  const currentSignal = latestSignal?.signal || 0
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      {/* Current Signal Banner */}
      <div className={`card flex items-center justify-between ${
        currentSignal === 1 ? 'border-l-4 border-green-500' : 
        currentSignal === -1 ? 'border-l-4 border-red-500' : 
        'border-l-4 border-slate-500'
      }`}>
        <div className="flex items-center gap-4">
          <div className={`w-12 h-12 rounded-full flex items-center justify-center ${
            currentSignal === 1 ? 'bg-green-500/20' : 
            currentSignal === -1 ? 'bg-red-500/20' : 
            'bg-slate-500/20'
          }`}>
            {currentSignal === 1 ? <ArrowUp className="text-green-400" size={24} /> :
             currentSignal === -1 ? <ArrowDown className="text-red-400" size={24} /> :
             <Minus className="text-slate-400" size={24} />}
          </div>
          <div>
            <div className="text-sm text-slate-400">Current Signal</div>
            <div className="text-2xl font-bold">
              {currentSignal === 1 ? 'LONG' : currentSignal === -1 ? 'SHORT' : 'NEUTRAL'}
            </div>
          </div>
        </div>
        <div className="text-right">
          <div className="text-sm text-slate-400">Price</div>
          <div className="text-xl font-mono font-bold">
            ${liveTicker?.price?.toLocaleString(undefined, { minimumFractionDigits: 2 }) || 
              klines[klines.length - 1]?.close.toLocaleString()}
          </div>
        </div>
      </div>
      
      {/* Price Chart with Signals */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Price with Entry/Exit Signals</h3>
        <div className="h-80">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={priceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} tickFormatter={v => `$${v.toLocaleString()}`} domain={['auto', 'auto']} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                formatter={(value) => [`$${value.toLocaleString()}`, 'Price']}
              />
              <Line 
                type="monotone" 
                dataKey="price" 
                stroke="#f7931a" 
                strokeWidth={2}
                dot={false}
              />
              {/* Entry markers would go here in production */}
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="flex gap-4 mt-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-green-500"></div>
            <span>Long Entry</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-red-500"></div>
            <span>Short Entry</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 rounded-full bg-slate-500"></div>
            <span>Exit</span>
          </div>
        </div>
      </div>
      
      {/* Signal Feed */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Recent Signals</h3>
        <div className="space-y-2 max-h-96 overflow-y-auto">
          {signals.slice(-20).reverse().map((signal, i) => (
            <div 
              key={i}
              className={`flex items-center justify-between p-3 rounded-lg ${
                signal.signal === 1 ? 'bg-green-500/10 border border-green-500/20' :
                signal.signal === -1 ? 'bg-red-500/10 border border-red-500/20' :
                'bg-slate-500/10 border border-slate-500/20'
              }`}
            >
              <div className="flex items-center gap-3">
                <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                  signal.signal === 1 ? 'bg-green-500/20' :
                  signal.signal === -1 ? 'bg-red-500/20' :
                  'bg-slate-500/20'
                }`}>
                  {signal.signal === 1 ? <ArrowUp className="text-green-400" size={16} /> :
                   signal.signal === -1 ? <ArrowDown className="text-red-400" size={16} /> :
                   <Minus className="text-slate-400" size={16} />}
                </div>
                <div>
                  <div className="font-medium">
                    {signal.signal === 1 ? 'LONG' : signal.signal === -1 ? 'SHORT' : 'FLAT'}
                  </div>
                  <div className="text-xs text-slate-400">{signal.reason}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="font-mono">${signal.price.toLocaleString()}</div>
                <div className="text-xs text-slate-400">{signal.time}</div>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      {/* Signal Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Total Signals</div>
          <div className="text-2xl font-bold">{signals.length}</div>
        </div>
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Long Signals</div>
          <div className="text-2xl font-bold text-green-400">
            {signals.filter(s => s.signal === 1).length}
          </div>
        </div>
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Short Signals</div>
          <div className="text-2xl font-bold text-red-400">
            {signals.filter(s => s.signal === -1).length}
          </div>
        </div>
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Avg Strength</div>
          <div className="text-2xl font-bold">
            {(signals.reduce((acc, s) => acc + s.strength, 0) / signals.length * 100 || 0).toFixed(0)}%
          </div>
        </div>
      </div>
    </div>
  )
}
