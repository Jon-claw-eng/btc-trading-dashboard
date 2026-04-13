import React, { useState, useEffect } from 'react'
import { BrowserRouter, Routes, Route, NavLink, useLocation } from 'react-router-dom'
import { TrendingUp, BarChart2, Activity, FlaskConical, Layers, Sun, Moon, RefreshCw } from 'lucide-react'
import Dashboard from './pages/Dashboard'
import Signals from './pages/Signals'
import Indicators from './pages/Indicators'
import Backtest from './pages/Backtest'
import Derivatives from './pages/Derivatives'

function Layout({ children }) {
  const [darkMode, setDarkMode] = useState(true)
  const [lastUpdate, setLastUpdate] = useState(new Date())
  
  const toggleDarkMode = () => {
    setDarkMode(!darkMode)
    document.documentElement.classList.toggle('light')
  }
  
  const navItems = [
    { to: '/', icon: TrendingUp, label: 'Portfolio' },
    { to: '/signals', icon: Activity, label: 'Signals' },
    { to: '/indicators', icon: BarChart2, label: 'Indicators' },
    { to: '/backtest', icon: FlaskConical, label: 'Backtest' },
    { to: '/derivatives', icon: Layers, label: 'Derivatives' },
  ]
  
  return (
    <div className={`min-h-screen ${darkMode ? 'dark' : 'light'}`}>
      <div className="min-h-screen bg-slate-900 text-white">
        {/* Header */}
        <header className="border-b border-slate-700 bg-slate-800/50 backdrop-blur-sm sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 py-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-400 to-orange-600 flex items-center justify-center font-bold text-white">
                  ₿
                </div>
                <h1 className="text-lg font-semibold">BTC Trading Dashboard</h1>
                <span className="text-xs bg-orange-500/20 text-orange-400 px-2 py-0.5 rounded">LIVE</span>
              </div>
              
              <div className="flex items-center gap-4">
                <div className="text-xs text-slate-400">
                  Last update: {lastUpdate.toLocaleTimeString()}
                </div>
                <button 
                  onClick={() => setLastUpdate(new Date())}
                  className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                  title="Refresh"
                >
                  <RefreshCw size={16} className="text-slate-400 hover:text-white" />
                </button>
                <button 
                  onClick={toggleDarkMode}
                  className="p-2 hover:bg-slate-700 rounded-lg transition-colors"
                  title={darkMode ? 'Light mode' : 'Dark mode'}
                >
                  {darkMode ? <Sun size={16} /> : <Moon size={16} />}
                </button>
              </div>
            </div>
            
            {/* Nav */}
            <nav className="flex gap-1 mt-3 overflow-x-auto">
              {navItems.map(({ to, icon: Icon, label }) => (
                <NavLink
                  key={to}
                  to={to}
                  className={({ isActive }) => 
                    `flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors whitespace-nowrap
                    ${isActive 
                      ? 'bg-blue-600 text-white' 
                      : 'text-slate-400 hover:text-white hover:bg-slate-700'
                    }`
                  }
                >
                  <Icon size={16} />
                  {label}
                </NavLink>
              ))}
            </nav>
          </div>
        </header>
        
        {/* Main Content */}
        <main className="max-w-7xl mx-auto px-4 py-6">
          {children}
        </main>
      </div>
    </div>
  )
}

function App() {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/signals" element={<Signals />} />
          <Route path="/indicators" element={<Indicators />} />
          <Route path="/backtest" element={<Backtest />} />
          <Route path="/derivatives" element={<Derivatives />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  )
}

export default App
