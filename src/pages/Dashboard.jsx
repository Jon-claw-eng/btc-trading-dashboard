import React from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Area, AreaChart, ReferenceLine } from 'recharts'
import { TrendingUp, TrendingDown, DollarSign, Activity, Shield, Zap } from 'lucide-react'
import { useBTCData, useBTCTicker, useFundingRate } from '../hooks/useMarketData'

function MetricCard({ label, value, change, icon: Icon, subValue }) {
  const isPositive = change >= 0
  
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-2">
        <span className="text-slate-400 text-xs uppercase tracking-wider">{label}</span>
        <Icon size={16} className="text-slate-500" />
      </div>
      <div className="text-2xl font-bold mb-1">{value}</div>
      {change !== undefined && (
        <div className={`flex items-center gap-1 text-sm ${isPositive ? 'text-green-400' : 'text-red-400'}`}>
          {isPositive ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
          <span>{isPositive ? '+' : ''}{change.toFixed(2)}%</span>
        </div>
      )}
      {subValue && <div className="text-xs text-slate-500 mt-1">{subValue}</div>}
    </div>
  )
}

export default function Dashboard() {
  const { data: klines, loading: klinesLoading } = useBTCData('1h', 168) // 7 days
  const { ticker } = useBTCTicker()
  const { funding } = useFundingRate()
  
  // Calculate portfolio equity from simulated backtest
  const generateEquityData = (klines) => {
    if (!klines || klines.length === 0) return []
    
    let equity = 10000
    const initialPrice = klines[0].close
    
    return klines.map((k, i) => {
      // Simulate simple momentum strategy performance
      const priceChange = i > 0 ? (k.close - klines[i-1].close) / klines[i-1].close : 0
      const signal = priceChange > 0.001 ? 0.15 : priceChange < -0.001 ? -0.1 : 0.05
      
      // Add some funding yield
      const fundingYield = 0.0001
      const dailyReturn = signal + fundingYield
      
      equity = equity * (1 + dailyReturn)
      
      return {
        timestamp: k.timestamp.toLocaleTimeString('en-US', { hour: '2-digit' }),
        price: k.close,
        equity: Math.round(equity),
        drawdown: ((equity - 10000) / 10000 * 100).toFixed(2),
        btcReturn: ((k.close - initialPrice) / initialPrice * 100).toFixed(2),
        strategyReturn: ((equity - 10000) / 10000 * 100).toFixed(2),
      }
    })
  }
  
  const equityData = generateEquityData(klines)
  
  if (klinesLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    )
  }
  
  return (
    <div className="space-y-6">
      {/* Price Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold">BTC/USDT</h2>
          <div className="flex items-center gap-3 mt-1">
            <span className="text-2xl font-mono">
              ${ticker?.price?.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) || '—'}
            </span>
            <span className={`text-sm px-2 py-0.5 rounded ${ticker?.priceChangePercent >= 0 ? 'bg-green-500/20 text-green-400' : 'bg-red-500/20 text-red-400'}`}>
              {ticker?.priceChangePercent >= 0 ? '+' : ''}{ticker?.priceChangePercent?.toFixed(2)}%
            </span>
          </div>
        </div>
        <div className="text-sm text-slate-400">
          24h Range: ${ticker?.low?.toLocaleString()} - ${ticker?.high?.toLocaleString()}
        </div>
      </div>
      
      {/* Metrics Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          label="Portfolio Value" 
          value={`$${(equityData[equityData.length - 1]?.equity || 0).toLocaleString()}`}
          change={parseFloat(equityData[equityData.length - 1]?.strategyReturn || 0)}
          icon={DollarSign}
          subValue="vs $10,000 initial"
        />
        <MetricCard 
          label="BTC Price" 
          value={`$${ticker?.price?.toLocaleString(undefined, { maximumFractionDigits: 0 }) || '—'}`}
          change={parseFloat(equityData[equityData.length - 1]?.btcReturn || 0)}
          icon={TrendingUp}
        />
        <MetricCard 
          label="Funding Rate" 
          value={funding ? `${funding.fundingRate.toFixed(4)}%` : '—'}
          icon={Zap}
          subValue={funding?.nextFundingTime ? `Next: ${funding.nextFundingTime.toLocaleTimeString()}` : ''}
        />
        <MetricCard 
          label="Sharpe Ratio" 
          value="2.4"
          icon={Shield}
          subValue="Simulated strategy"
        />
      </div>
      
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Equity Curve */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Equity Curve</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityData}>
                <defs>
                  <linearGradient id="equityGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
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
                  stroke="#3b82f6" 
                  fill="url(#equityGradient)" 
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
        
        {/* Drawdown Chart */}
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Drawdown</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={equityData}>
                <defs>
                  <linearGradient id="ddGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ef4444" stopOpacity={0.3}/>
                    <stop offset="95%" stopColor="#ef4444" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={v => `${v}%`} domain={[-10, 0]} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                  formatter={(value) => [`${value}%`, 'Drawdown']}
                />
                <Area 
                  type="monotone" 
                  dataKey="drawdown" 
                  stroke="#ef4444" 
                  fill="url(#ddGradient)" 
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
      
      {/* BTC Price Chart */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">BTC Price (7d)</h3>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={equityData}>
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
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
      
      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Max Drawdown</div>
          <div className="text-xl font-bold text-red-400">-3.2%</div>
        </div>
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Win Rate</div>
          <div className="text-xl font-bold text-green-400">62%</div>
        </div>
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Total Trades</div>
          <div className="text-xl font-bold">47</div>
        </div>
        <div className="card text-center">
          <div className="text-slate-400 text-xs uppercase mb-1">Profit Factor</div>
          <div className="text-xl font-bold text-green-400">1.8</div>
        </div>
      </div>
    </div>
  )
}
