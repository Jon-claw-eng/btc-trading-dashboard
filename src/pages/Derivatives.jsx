import React, { useState, useEffect } from 'react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, ComposedChart, Area, Legend } from 'recharts'
import { Layers, Zap, Shield, TrendingUp, ArrowRight, Activity, Clock, DollarSign, AlertCircle } from 'lucide-react'
import { useFundingRate } from '../hooks/useMarketData'
import { fetchHistoricalFunding } from '../api/btc'

function ArbitrageCard({ opportunity }) {
  return (
    <div className="card border-l-4 border-green-500">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Shield size={16} className="text-green-400" />
          <span className="font-medium">Funding Arbitrage</span>
        </div>
        <span className={`text-xs px-2 py-0.5 rounded ${
          opportunity.confidence > 0.8 ? 'bg-green-500/20 text-green-400' :
          opportunity.confidence > 0.6 ? 'bg-yellow-500/20 text-yellow-400' :
          'bg-red-500/20 text-red-400'
        }`}>
          {opportunity.confidence > 0.8 ? 'High' : opportunity.confidence > 0.6 ? 'Med' : 'Low'} Confidence
        </span>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mb-3">
        <div>
          <div className="text-xs text-slate-400">Long Exchange</div>
          <div className="font-medium capitalize">{opportunity.longExchange}</div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Short Exchange</div>
          <div className="font-medium capitalize">{opportunity.shortExchange}</div>
        </div>
      </div>
      
      <div className="flex items-center gap-4 text-sm">
        <div>
          <span className="text-slate-400">Funding Diff: </span>
          <span className="text-green-400 font-medium">+{opportunity.fundingDiff}%</span>
        </div>
        <div>
          <span className="text-slate-400">Est. Daily: </span>
          <span className="text-green-400 font-medium">+{opportunity.estDailyReturn}%</span>
        </div>
      </div>
      
      <button className="btn btn-primary w-full mt-4 text-sm">
        Execute Trade
      </button>
    </div>
  )
}

function OptionsFlowCard({ flow }) {
  return (
    <div className="card">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Activity size={16} className="text-blue-400" />
          <span className="font-medium">Options Flow</span>
        </div>
        <span className="text-xs text-slate-400">Deribit</span>
      </div>
      
      <div className="space-y-2">
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Put/Call Ratio</span>
          <span className={`font-medium ${flow.pcRatio > 1 ? 'text-red-400' : 'text-green-400'}`}>
            {flow.pcRatio.toFixed(2)}
          </span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Total Call OI</span>
          <span className="font-medium">{flow.totalCallOI.toFixed(2)} BTC</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Total Put OI</span>
          <span className="font-medium">{flow.totalPutOI.toFixed(2)} BTC</span>
        </div>
        <div className="flex justify-between items-center">
          <span className="text-slate-400">Signal</span>
          <span className={`font-medium ${flow.signal}`}>
            {flow.signal === 'bullish' ? '📈 Bullish' : flow.signal === 'bearish' ? '📉 Bearish' : '↔️ Neutral'}
          </span>
        </div>
      </div>
    </div>
  )
}

function DeltaNeutralCard({ funding }) {
  return (
    <div className="card border-l-4 border-blue-500">
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <Layers size={16} className="text-blue-400" />
          <span className="font-medium">Delta Neutral Yield</span>
        </div>
      </div>
      
      <div className="grid grid-cols-2 gap-4 mb-3">
        <div>
          <div className="text-xs text-slate-400">Current Funding</div>
          <div className={`text-lg font-bold ${funding >= 0 ? 'text-green-400' : 'text-red-400'}`}>
            {(funding * 100).toFixed(4)}%
          </div>
        </div>
        <div>
          <div className="text-xs text-slate-400">Est. APY</div>
          <div className="text-lg font-bold text-green-400">
            {((funding * 3 * 365) * 100).toFixed(1)}%
          </div>
        </div>
      </div>
      
      <div className="text-xs text-slate-400 mb-3">
        Long Spot + Short Perpetual = Earn funding with near-zero delta
      </div>
      
      <div className="flex gap-2">
        <button className="btn btn-primary flex-1 text-sm">
          Enter Position
        </button>
        <button className="btn btn-secondary flex-1 text-sm">
          View Strategy
        </button>
      </div>
    </div>
  )
}

export default function Derivatives() {
  const { funding, loading: fundingLoading } = useFundingRate()
  const [historicalFunding, setHistoricalFunding] = useState([])
  const [arbitrageOpps, setArbitrageOpps] = useState([])
  
  useEffect(() => {
    fetchHistoricalFunding(30).then(data => {
      setHistoricalFunding(data)
    })
  }, [])
  
  // Generate mock arbitrage opportunities
  useEffect(() => {
    if (funding) {
      // Mock data - in production, compare across exchanges
      setArbitrageOpps([
        {
          id: 1,
          longExchange: 'binance',
          shortExchange: 'bybit',
          fundingDiff: 0.002,
          estDailyReturn: 0.18,
          confidence: 0.85,
        },
        {
          id: 2,
          longExchange: 'okx',
          shortExchange: 'binance',
          fundingDiff: 0.0015,
          estDailyReturn: 0.13,
          confidence: 0.72,
        },
      ])
    }
  }, [funding])
  
  // Mock options flow
  const optionsFlow = {
    pcRatio: 1.2,
    totalCallOI: 12500,
    totalPutOI: 15000,
    signal: 'bearish',
  }
  
  // Chart data for funding history
  const fundingChartData = historicalFunding.slice(-30).map(f => ({
    timestamp: f.timestamp.toLocaleDateString(),
    fundingRate: f.fundingRate,
  }))
  
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Derivatives</h2>
        <div className="text-sm text-slate-400">
          {fundingLoading ? 'Loading...' : `Updated: ${new Date().toLocaleTimeString()}`}
        </div>
      </div>
      
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-blue-500/20 flex items-center justify-center">
            <Zap className="text-blue-400" size={24} />
          </div>
          <div>
            <div className="text-sm text-slate-400">Binance Funding Rate</div>
            <div className={`text-2xl font-bold ${funding && funding.fundingRate >= 0 ? 'text-green-400' : 'text-red-400'}`}>
              {funding ? `${funding.fundingRate >= 0 ? '+' : ''}${funding.fundingRate.toFixed(4)}%` : '—'}
            </div>
          </div>
        </div>
        
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-green-500/20 flex items-center justify-center">
            <TrendingUp className="text-green-400" size={24} />
          </div>
          <div>
            <div className="text-sm text-slate-400">Delta Neutral Est. APY</div>
            <div className="text-2xl font-bold text-green-400">
              {funding ? `${(funding.fundingRate * 3 * 365 * 100).toFixed(1)}%` : '—'}
            </div>
          </div>
        </div>
        
        <div className="card flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-orange-500/20 flex items-center justify-center">
            <DollarSign className="text-orange-400" size={24} />
          </div>
          <div>
            <div className="text-sm text-slate-400">Next Funding</div>
            <div className="text-xl font-bold">
              {funding?.nextFundingTime?.toLocaleTimeString() || '—'}
            </div>
          </div>
        </div>
      </div>
      
      {/* Funding Rate History */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Funding Rate History (30d)</h3>
        <div className="h-64">
          {fundingChartData.length > 0 ? (
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={fundingChartData}>
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="timestamp" stroke="#64748b" fontSize={10} />
                <YAxis stroke="#64748b" fontSize={10} tickFormatter={v => `${v.toFixed(3)}%`} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155' }}
                  formatter={(value) => [`${value.toFixed(4)}%`, 'Funding Rate']}
                />
                <ReferenceLine y={0} stroke="#64748b" />
                <Bar dataKey="fundingRate" fill="#3b82f6" opacity={0.5} name="Funding Rate" />
                <Line type="monotone" dataKey="fundingRate" stroke="#3b82f6" strokeWidth={2} dot={false} />
              </ComposedChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex items-center justify-center h-full text-slate-400">
              No funding data available
            </div>
          )}
        </div>
      </div>
      
      {/* Strategy Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        <DeltaNeutralCard funding={funding?.fundingRate / 100 || 0} />
        <OptionsFlowCard flow={optionsFlow} />
        
        {arbitrageOpps.length > 0 && (
          <ArbitrageCard opportunity={arbitrageOpps[0]} />
        )}
      </div>
      
      {/* More Arbitrage Opportunities */}
      {arbitrageOpps.length > 1 && (
        <div className="card">
          <h3 className="text-lg font-semibold mb-4">Cross-Exchange Arbitrage</h3>
          <div className="space-y-3">
            {arbitrageOpps.slice(1).map(opp => (
              <div 
                key={opp.id}
                className="flex items-center justify-between p-3 bg-slate-800/50 rounded-lg"
              >
                <div className="flex items-center gap-3">
                  <div className="flex items-center gap-1 text-sm">
                    <span className="text-green-400 capitalize">{opp.longExchange}</span>
                    <ArrowRight size={14} className="text-slate-500" />
                    <span className="text-red-400 capitalize">{opp.shortExchange}</span>
                  </div>
                </div>
                <div className="flex items-center gap-4">
                  <div className="text-right">
                    <div className="text-xs text-slate-400">Est. Return</div>
                    <div className="text-green-400 font-medium">+{opp.estDailyReturn}%/day</div>
                  </div>
                  <button className="btn btn-secondary text-sm">
                    Execute
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
      
      {/* Covered Call / Protective Put Calculator */}
      <div className="card">
        <h3 className="text-lg font-semibold mb-4">Options Strategy Estimator</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Covered Call */}
          <div className="p-4 bg-green-500/10 rounded-lg border border-green-500/20">
            <div className="font-medium mb-2 flex items-center gap-2">
              <TrendingUp size={16} className="text-green-400" />
              Covered Call
            </div>
            <div className="text-3xl font-bold text-green-400 mb-1">
              +{(funding ? 2.5 : 0).toFixed(2)}%
            </div>
            <div className="text-xs text-slate-400">Est. Weekly Income</div>
            <div className="text-xs text-slate-500 mt-2">
              Sell 5% OTM calls, earn premium
            </div>
          </div>
          
          {/* Protective Put */}
          <div className="p-4 bg-red-500/10 rounded-lg border border-red-500/20">
            <div className="font-medium mb-2 flex items-center gap-2">
              <Shield size={16} className="text-red-400" />
              Protective Put
            </div>
            <div className="text-3xl font-bold text-red-400 mb-1">
              -{(funding ? 1.8 : 0).toFixed(2)}%
            </div>
            <div className="text-xs text-slate-400">Est. Monthly Cost</div>
            <div className="text-xs text-slate-500 mt-2">
              Buy 10% OTM puts for downside protection
            </div>
          </div>
          
          {/* Collar */}
          <div className="p-4 bg-blue-500/10 rounded-lg border border-blue-500/20">
            <div className="font-medium mb-2 flex items-center gap-2">
              <Layers size={16} className="text-blue-400" />
              Collar
            </div>
            <div className="text-3xl font-bold text-blue-400 mb-1">
              +{(funding ? 0.5 : 0).toFixed(2)}%
            </div>
            <div className="text-xs text-slate-400">Est. Net Premium</div>
            <div className="text-xs text-slate-500 mt-2">
              Covered call funds protective put
            </div>
          </div>
        </div>
      </div>
      
      {/* Disclaimer */}
      <div className="text-xs text-slate-500 text-center">
        ⚠️ Derivatives trading involves significant risk. Past performance does not guarantee future results.
        Always do your own research before trading.
      </div>
    </div>
  )
}
