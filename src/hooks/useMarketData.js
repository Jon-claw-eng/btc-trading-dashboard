import { useState, useEffect, useCallback } from 'react'
import {
  fetchBTCKlines,
  fetchBTCTicker,
  fetchFundingRate,
  calculateSMA,
  calculateEMA,
  calculateMACD,
  calculateBollingerBands,
  calculateRSI,
  calculateBBW,
  calculateVolumeProfile
} from '../api/btc'

export function useBTCData(interval = '1h', limit = 500, refreshInterval = 60000) {
  const [data, setData] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [lastUpdate, setLastUpdate] = useState(null)
  
  const fetchData = useCallback(async () => {
    try {
      setError(null)
      const result = await fetchBTCKlines(interval, limit)
      if (result.length > 0) {
        setData(result)
        setLastUpdate(new Date())
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [interval, limit])
  
  useEffect(() => {
    fetchData()
    
    const intervalId = setInterval(fetchData, refreshInterval)
    return () => clearInterval(intervalId)
  }, [fetchData, refreshInterval])
  
  return { data, loading, error, lastUpdate, refresh: fetchData }
}

export function useBTCTicker(refreshInterval = 30000) {
  const [ticker, setTicker] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  const fetchData = useCallback(async () => {
    try {
      const result = await fetchBTCTicker()
      if (result) {
        setTicker(result)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])
  
  useEffect(() => {
    fetchData()
    const intervalId = setInterval(fetchData, refreshInterval)
    return () => clearInterval(intervalId)
  }, [fetchData, refreshInterval])
  
  return { ticker, loading, error, refresh: fetchData }
}

export function useFundingRate(refreshInterval = 60000) {
  const [funding, setFunding] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  
  const fetchData = useCallback(async () => {
    try {
      const result = await fetchFundingRate()
      if (result) {
        setFunding(result)
      }
    } catch (err) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [])
  
  useEffect(() => {
    fetchData()
    const intervalId = setInterval(fetchData, refreshInterval)
    return () => clearInterval(intervalId)
  }, [fetchData, refreshInterval])
  
  return { funding, loading, error, refresh: fetchData }
}

export function useIndicators(data) {
  const [indicators, setIndicators] = useState({
    sma20: [],
    sma50: [],
    ema12: [],
    ema26: [],
    macd: [],
    bollinger: [],
    rsi: [],
    bbw: [],
  })
  
  useEffect(() => {
    if (!data || data.length === 0) return
    
    const macdData = calculateMACD(data)
    setIndicators({
      sma20: calculateSMA(data, 20),
      sma50: calculateSMA(data, 50),
      ema12: calculateEMA(data, 12),
      ema26: calculateEMA(data, 26),
      macd: macdData.macdLine,
      signal: macdData.signalLine,
      bollinger: calculateBollingerBands(data),
      rsi: calculateRSI(data),
      bbw: calculateBBW(data),
    })
  }, [data])
  
  return indicators
}
