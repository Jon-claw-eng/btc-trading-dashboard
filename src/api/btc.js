import axios from 'axios'

const BASE_URL = 'https://api.binance.com/api/v3'

// Fetch BTC/USDT Klines (OHLCV)
export async function fetchBTCKlines(interval = '1h', limit = 500) {
  try {
    const response = await axios.get(`${BASE_URL}/klines`, {
      params: { symbol: 'BTCUSDT', interval, limit }
    })
    
    return response.data.map(k => ({
      timestamp: new Date(k[0]),
      open: parseFloat(k[1]),
      high: parseFloat(k[2]),
      low: parseFloat(k[3]),
      close: parseFloat(k[4]),
      volume: parseFloat(k[5]),
    }))
  } catch (error) {
    console.error('Failed to fetch klines:', error)
    return []
  }
}

// Fetch 24h ticker
export async function fetchBTCTicker() {
  try {
    const response = await axios.get(`${BASE_URL}/ticker/24hr`, {
      params: { symbol: 'BTCUSDT' }
    })
    
    return {
      price: parseFloat(response.data.lastPrice),
      priceChange: parseFloat(response.data.priceChange),
      priceChangePercent: parseFloat(response.data.priceChangePercent),
      high: parseFloat(response.data.highPrice),
      low: parseFloat(response.data.lowPrice),
      volume: parseFloat(response.data.volume),
      quoteVolume: parseFloat(response.data.quoteVolume),
    }
  } catch (error) {
    console.error('Failed to fetch ticker:', error)
    return null
  }
}

// Fetch funding rate
export async function fetchFundingRate() {
  try {
    const response = await axios.get(`${BASE_URL}/premiumIndex`, {
      params: { symbol: 'BTCUSDT' }
    })
    
    return {
      markPrice: parseFloat(response.data.markPrice),
      indexPrice: parseFloat(response.data.indexPrice),
      fundingRate: parseFloat(response.data.lastFundingRate) * 100,
      nextFundingTime: new Date(parseInt(response.data.nextFundingTime)),
    }
  } catch (error) {
    console.error('Failed to fetch funding rate:', error)
    return null
  }
}

// Fetch order book depth
export async function fetchOrderBook(depth = 20) {
  try {
    const response = await axios.get(`${BASE_URL}/depth`, {
      params: { symbol: 'BTCUSDT', limit: depth }
    })
    
    return {
      bids: response.data.bids.map(([price, qty]) => ({ price: parseFloat(price), qty: parseFloat(qty) })),
      asks: response.data.asks.map(([price, qty]) => ({ price: parseFloat(price), qty: parseFloat(qty) })),
    }
  } catch (error) {
    console.error('Failed to fetch order book:', error)
    return null
  }
}

// Fetch historical funding rates
export async function fetchHistoricalFunding(days = 30) {
  try {
    const endTime = Date.now()
    const startTime = endTime - days * 24 * 60 * 60 * 1000
    
    const response = await axios.get(`${BASE_URL}/fundingRate`, {
      params: { symbol: 'BTCUSDT', startTime, limit: 1000 }
    })
    
    return response.data.map(d => ({
      timestamp: new Date(d.fundingTime),
      fundingRate: parseFloat(d.fundingRate) * 100,
    }))
  } catch (error) {
    console.error('Failed to fetch historical funding:', error)
    return []
  }
}

// Technical indicators calculations (client-side)
export function calculateSMA(data, period) {
  const result = []
  for (let i = period - 1; i < data.length; i++) {
    const sum = data.slice(i - period + 1, i + 1).reduce((acc, d) => acc + d.close, 0)
    result.push({ timestamp: data[i].timestamp, value: sum / period })
  }
  return result
}

export function calculateEMA(data, period) {
  const k = 2 / (period + 1)
  const result = [{ timestamp: data[0].timestamp, value: data[0].close }]
  
  for (let i = 1; i < data.length; i++) {
    const prev = result[result.length - 1].value
    const current = data[i].close
    const ema = current * k + prev * (1 - k)
    result.push({ timestamp: data[i].timestamp, value: ema })
  }
  return result
}

export function calculateMACD(data, fast = 12, slow = 26, signal = 9) {
  const emaFast = calculateEMA(data, fast)
  const emaSlow = calculateEMA(data, slow)
  
  const macdLine = []
  for (let i = 0; i < emaFast.length; i++) {
    const slowIdx = i - (fast - slow)
    if (slowIdx >= 0) {
      macdLine.push({
        timestamp: emaFast[i].timestamp,
        value: emaFast[i].value - emaSlow[slowIdx].value
      })
    }
  }
  
  // Signal line (EMA of MACD)
  const signalData = macdLine.map(d => ({ timestamp: d.timestamp, close: d.value }))
  const signalLine = calculateEMA(signalData, signal)
  
  return { macdLine, signalLine }
}

export function calculateBollingerBands(data, period = 20, stdDev = 2) {
  const sma = calculateSMA(data, period)
  const result = []
  
  for (let i = period - 1; i < data.length; i++) {
    const slice = data.slice(i - period + 1, i + 1)
    const mean = sma[i - period + 1].value
    
    // Calculate std dev
    const squaredDiffs = slice.map(d => Math.pow(d.close - mean, 2))
    const variance = squaredDiffs.reduce((a, b) => a + b, 0) / period
    const std = Math.sqrt(variance)
    
    result.push({
      timestamp: data[i].timestamp,
      upper: mean + stdDev * std,
      middle: mean,
      lower: mean - stdDev * std,
      bandwidth: (stdDev * std) / mean * 2
    })
  }
  return result
}

export function calculateRSI(data, period = 14) {
  const result = []
  let avgGain = 0
  let avgLoss = 0
  
  // Initial average
  for (let i = 1; i <= period; i++) {
    const change = data[i].close - data[i - 1].close
    if (change > 0) avgGain += change
    else avgLoss -= change
  }
  avgGain /= period
  avgLoss /= period
  
  for (let i = period; i < data.length; i++) {
    if (i > period) {
      const change = data[i].close - data[i - 1].close
      const gain = change > 0 ? change : 0
      const loss = change < 0 ? -change : 0
      
      avgGain = (avgGain * (period - 1) + gain) / period
      avgLoss = (avgLoss * (period - 1) + loss) / period
    }
    
    const rs = avgGain / (avgLoss || 1e-10)
    const rsi = 100 - (100 / (1 + rs))
    
    result.push({ timestamp: data[i].timestamp, value: rsi })
  }
  return result
}

export function calculateBBW(data, period = 20) {
  const bands = calculateBollingerBands(data, period)
  return bands.map(b => ({
    timestamp: b.timestamp,
    value: b.bandwidth
  }))
}

export function calculateVolumeProfile(data, period = 20) {
  const result = []
  for (let i = period - 1; i < data.length; i++) {
    const avgVolume = data.slice(i - period + 1, i + 1).reduce((acc, d) => acc + d.volume, 0) / period
    const currentVolume = data[i].volume
    result.push({
      timestamp: data[i].timestamp,
      value: currentVolume / avgVolume
    })
  }
  return result
}
