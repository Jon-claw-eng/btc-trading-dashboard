import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine, ComposedChart, Bar, Area, Legend } from 'recharts'
import { useBTCData } from '../hooks/useMarketData'
import { calculateSMA, calculateEMA, calculateMACD, calculateBollingerBands, calculateRSI, calculateBBW, calculateVolumeProfile } from '../api/btc'

export default function Indicators() {
  const { data: klines, loading } = useBTCData('1h', 168)
  const [indicators, setIndicators] = useState({
    sma20: [],
    sma50: [],
    ema12: [],
    ema26: [],
    macd: [],
    signal: [],
    bollinger: [],
    rsi: [],
    bbw: [],
    volume: [],
  })
  
  useEffect(() => {
    if (klines && klines.length > 0) {
      const macdData = calculateMACD(klines)
      const bollingerData = calculateBollingerBands(klines)
      const rsiData = calculateRSI(klines)
      const bbwData = calculateBBW(klines)
      const volumeData = calculateVolumeProfile(klines)
      
      setIndicators({
        sma20: calculateSMA(klines, 20),
        sma50: calculateSMA(klines, 50),
        ema12: calculateEMA(klines, 12),
        ema26: calculateEMA(klines, 26),
        macd: macdData.macdLine,
        signal: macdData.signalLine,
        bollinger: bollingerData,
        rsi: rsiData,
        bbw: bbwData,
        volume: volumeData,
      })
    }
  }, [klines])
  
  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }
  
  // Merge price data with indicators for charting
  const chartData = klines.slice(20).map((k, i) => ({
    timestamp: k.timestamp.toLocaleTimeString('en-US', { hour: '2-digit' }),
    price: k.close,
    sma20: indicators.sma20[i]?.value,
    sma50: indicators.sma50[i]?.value,
    ema12: indicators.ema12[i]?.value,
    ema26: indicators.ema26[i]?.value,
    bb_upper: indicators.bollinger[i]?.upper,
    bb_middle: indicators.bollinger[i]?.middle,
    bb_lower: indicators.bollinger[i]?.lower,
  }))
  
  const macdData = indicators.macd.map((m, i) => ({
    timestamp: m.timestamp.toLocaleTimeString('en-US', { hour: '2-digit' }),
    macd: m.value,
    signal: indicators.signal[i]?.value,
    histogram: m.value - (indicators.signal[i]?.value || 0),
  })).filter(d => d.macd !== undefined)
  
  const rsiData = indicators.rsi.map((r, i) => ({
    timestamp: r.timestamp.toLocaleTimeString('en-US', { hour: '2-digit' }),
    rsi: r.value,
  }))
  
  const bbwData = indicators.bbw.map((b, i) => ({
    timestamp: b.timestamp.toLocaleTimeString('en-US', { hour: '2-digit' }),
    bbw: b.value * 100,
  }))
  
  const volumeData = klines.slice(20).map((k, i) => ({
    timestamp: k.timestamp.toLocaleTimeString('en-US', { hour: '2-digit' }),
    volume: k.volume,
    volumeRatio: indicators.volume[i]?.value || 1,
  }))
  
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Technical Indicators</h2>
        <div className="text-sm text-slate-400">Timeframe: 1H</div>
      </div>
      
      {/* Price with Moving Averages */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Price with Moving Averages</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} tickFormatter={v => `$${v.toLocaleString()}`} domain={['auto', 'auto']} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                formatter={(value) => [`$${value?.toLocaleString() || 'N/A'}`, '']}
              />
              <Line type="monotone" dataKey="price" stroke="#f7931a" strokeWidth={2} dot={false} name="Price" />
              <Line type="monotone" dataKey="sma20" stroke="#3b82f6" strokeWidth={1} dot={false} name="SMA 20" />
              <Line type="monotone" dataKey="sma50" stroke="#8b5cf6" strokeWidth={1} dot={false} name="SMA 50" />
              <Line type="monotone" dataKey="ema12" stroke="#22c55e" strokeWidth={1} dot={false} name="EMA 12" />
              <Line type="monotone" dataKey="ema26" stroke="#ef4444" strokeWidth={1} dot={false} name="EMA 26" />
              <Legend />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      {/* Bollinger Bands */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Bollinger Bands</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={chartData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} tickFormatter={v => `$${v.toLocaleString()}`} domain={['auto', 'auto']} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                formatter={(value) => [`$${value?.toLocaleString() || 'N/A'}`, '']}
              />
              <Line type="monotone" dataKey="bb_upper" stroke="#94a3b8" strokeWidth={1} dot={false} name="Upper Band" />
              <Line type="monotone" dataKey="bb_middle" stroke="#f7931a" strokeWidth={2} dot={false} name="Middle (SMA)" />
              <Line type="monotone" dataKey="bb_lower" stroke="#94a3b8" strokeWidth={1} dot={false} name="Lower Band" />
              <Area 
                type="monotone" 
                dataKey="bb_upper" 
                stroke="none" 
                fill="#3b82f6" 
                fillOpacity={0.1}
                name="Band Width"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      {/* MACD */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">MACD</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={macdData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                formatter={(value) => [value?.toFixed(2), '']}
              />
              <Bar dataKey="histogram" fill="#3b82f6" opacity={0.5} name="Histogram" />
              <Line type="monotone" dataKey="macd" stroke="#3b82f6" strokeWidth={2} dot={false} name="MACD" />
              <Line type="monotone" dataKey="signal" stroke="#f97316" strokeWidth={2} dot={false} name="Signal" />
              <ReferenceLine y={0} stroke="#64748b" />
              <Legend />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      {/* RSI */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">RSI (14)</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={rsiData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
              <YAxis stroke="#64748b" fontSize={10} domain={[0, 100]} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                formatter={(value) => [value?.toFixed(2), 'RSI']}
              />
              <ReferenceLine y={70} stroke="#ef4444" strokeDasharray="3 3" />
              <ReferenceLine y={30} stroke="#22c55e" strokeDasharray="3 3" />
              <Area 
                type="monotone" 
                dataKey="rsi" 
                stroke="#8b5cf6" 
                fill="#8b5cf6" 
                fillOpacity={0.2}
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="flex justify-between text-xs text-slate-400 mt-2 px-2">
          <span>Oversold: &lt;30</span>
          <span>Neutral: 30-70</span>
          <span>Overbought: &gt;70</span>
        </div>
      </div>
      
      {/* Volume */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Volume</h3>
        <div className="h-64">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={volumeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
              <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
              <YAxis yAxisId="left" stroke="#64748b" fontSize={10} />
              <YAxis yAxisId="right" orientation="right" stroke="#64748b" fontSize={10} />
              <Tooltip 
                contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
              />
              <Bar yAxisId="left" dataKey="volume" fill="#3b82f6" opacity={0.6} name="Volume" />
              <Line yAxisId="right" type="monotone" dataKey="volumeRatio" stroke="#f97316" strokeWidth={2} dot={false} name="Volume Ratio" />
              <ReferenceLine yAxisId="right" y={1} stroke="#64748b" strokeDasharray="3 3" />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
        <div className="text-xs text-slate-400 mt-2 text-center">
          Volume Ratio &gt; 1 indicates above-average volume
        </div>
      </div>
    </div>
  )
}
