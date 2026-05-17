import { useState, useEffect } from 'react'
import {
  Activity, Zap, Server, ShieldAlert, Cpu,
  TrendingUp, TrendingDown, Clock, Home,
  Settings, Bell, Search, LayoutDashboard,
  Power, Droplets, Wind, Thermometer,
  Calculator, Tv, Fan, ShieldCheck, AlertTriangle, Info
} from 'lucide-react'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  LineChart,
  Line,
  PieChart,
  Pie
} from 'recharts'

function App() {
  const [readings, setReadings] = useState([])
  const [latestReading, setLatestReading] = useState(null)
  const [alerts, setAlerts] = useState([])
  const [appliances, setAppliances] = useState([])
  const [activeTab, setActiveTab] = useState('dashboard')
  const [currentTime, setCurrentTime] = useState(new Date().toLocaleTimeString('en-GB'))
  const [settings, setSettings] = useState(null)

  const API_BASE = 'http://localhost:8000/api'

  const fetchData = async () => {
    try {
      const res = await fetch(`${API_BASE}/realtime`)
      if (res.ok) {
        const data = await res.json()
        const now = new Date()
        data.ActualTime = now.toLocaleTimeString('en-GB')
        // Ensure values are rounded for display and charting
        data.total_power = parseFloat((data.total_power || 0).toFixed(2))
        
        setLatestReading(data);
        setReadings(data.today_readings || []);
        if (data.alerts) setAlerts(data.alerts);
      }
    } catch (err) {
      console.error("Failed to fetch live data", err)
    }
  }

  const fetchAppliances = async () => {
    try {
      const res = await fetch(`${API_BASE}/control/appliances`)
      if (res.ok) {
        const data = await res.json()
        setAppliances(data.appliances)
      }
    } catch (err) {
      console.error("Failed to fetch appliances", err)
    }
  }

  const fetchSettings = async () => {
    try {
      const res = await fetch(`${API_BASE}/settings`)
      if (res.ok) setSettings(await res.json())
    } catch (err) {
      console.error("Failed to fetch settings", err)
    }
  }

  useEffect(() => {
    fetchData()
    fetchAppliances()
    fetchSettings()
    const pollInterval = setInterval(() => {
      fetchData()
      fetchSettings()
    }, 60000)
    const clockInterval = setInterval(() => {
      setCurrentTime(new Date().toLocaleTimeString('en-GB'))
    }, 1000)
    return () => {
      clearInterval(pollInterval)
      clearInterval(clockInterval)
    }
  }, [])

  const toggleAppliance = async (name, currentState) => {
    try {
      await fetch(`${API_BASE}/control/appliance`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ appliance_name: name, is_on: !currentState })
      })
      fetchAppliances()
    } catch (err) {
      console.error("Failed to toggle appliance", err)
    }
  }

  const currentPower = latestReading ? (latestReading.total_power || 0).toFixed(2) : '0.00'
  const currentClockTime = currentTime
  const unitsConsumed = latestReading ? (latestReading.units_consumed || 0).toFixed(3) : '0.000'
  const predictedBill = latestReading && latestReading.predicted_bill !== undefined ? latestReading.predicted_bill.toFixed(2) : '0.00'

  const DEVICE_COLORS = {
    AC: '#6366f1', Fan: '#22c55e', TV: '#f97316', 
    Refrigerator: '#06b6d4', Heater: '#ef4444', WashingMachine: '#a855f7',
    Microwave: '#f59e0b', Monitor: '#3b82f6', MotorPump: '#ec4899', Others: '#9ca3af'
  };

  const applianceUsage = latestReading && latestReading.top_appliances ? Object.entries(latestReading.top_appliances)
    .filter(([key, val]) => val > 0)
    .map(([key, val]) => ({
      name: key,
      value: val,
      color: DEVICE_COLORS[key] || '#9ca3af'
    })) : []

  return (
    <div className="min-h-screen bg-[#020617] text-slate-200 font-['Inter',_sans-serif] flex overflow-hidden">
      {/* Premium Sidebar */}
      <aside className="w-64 bg-slate-950/50 border-r border-slate-800/50 flex flex-col p-6 backdrop-blur-xl z-20">
        <div className="flex items-center gap-3 mb-12">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-lg shadow-blue-500/20">
            <Zap className="text-white w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight text-white">Voltix<span className="text-blue-500">.</span></span>
        </div>

        <nav className="space-y-2 flex-grow">
          <NavItem icon={<LayoutDashboard size={20} />} label="Dashboard" active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} />
          <NavItem icon={<Activity size={20} />} label="Analytics" active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} />
          <NavItem icon={<Calculator size={20} />} label="Manual Prediction" active={activeTab === 'manual-prediction'} onClick={() => setActiveTab('manual-prediction')} />
          <NavItem icon={<Home size={20} />} label="Devices" active={activeTab === 'devices'} onClick={() => setActiveTab('devices')} />
          <NavItem icon={<Settings size={20} />} label="Settings" active={activeTab === 'settings'} onClick={() => setActiveTab('settings')} />
        </nav>

        <div className="mt-auto p-4 bg-gradient-to-br from-slate-900 to-slate-950 rounded-2xl border border-slate-800/50">
          <p className="text-xs text-slate-500 mb-2 uppercase tracking-widest font-semibold">Tier Status</p>
          <p className="text-sm font-medium text-white mb-1">Premium Household</p>
          <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mt-2">
            <div className="bg-blue-500 h-full w-[75%]"></div>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-grow overflow-y-auto relative h-screen custom-scrollbar">
        {/* Abstract Background Blobs */}
        <div className="absolute top-[-10%] left-[20%] w-[40%] h-[40%] bg-blue-600/10 rounded-full blur-[120px] -z-10 animate-pulse"></div>
        <div className="absolute bottom-[-10%] right-[10%] w-[30%] h-[30%] bg-indigo-600/10 rounded-full blur-[100px] -z-10"></div>

        <header className="sticky top-0 bg-[#020617]/80 backdrop-blur-md z-30 p-8 border-b border-white/5 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 w-4 h-4" />
              <input
                type="text"
                placeholder="Search appliances..."
                className="bg-slate-900/50 border border-slate-800/50 rounded-xl py-2 pl-10 pr-4 text-sm focus:outline-none focus:border-blue-500/50 transition-all w-64"
              />
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 text-xs font-semibold bg-emerald-500/10 text-emerald-400 px-3 py-1.5 rounded-full border border-emerald-500/20">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-ping"></div>
              NETWORK LIVE
            </div>

            <button className="relative p-2 text-slate-400 hover:text-white transition-colors">
              <Bell size={20} />
              {alerts.length > 0 && <span className="absolute top-1 right-1 w-2 h-2 bg-red-500 rounded-full"></span>}
            </button>

            <div className="h-8 w-px bg-slate-800 mx-2"></div>

            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-gradient-to-r from-slate-700 to-slate-800 border border-slate-600"></div>
              <span className="text-sm font-medium">{settings?.user?.name || 'User'}</span>
            </div>
          </div>
        </header>

        {activeTab === 'dashboard' ? (
          <DashboardView
            currentPower={currentPower}
            unitsConsumed={unitsConsumed}
            currentClockTime={currentClockTime}
            predictedBill={predictedBill}
            readings={readings}
            applianceUsage={applianceUsage}
            appliances={appliances}
            toggleAppliance={toggleAppliance}
            alerts={alerts}
            latestReading={latestReading}
            settings={settings}
          />
        ) : activeTab === 'analytics' ? (
          <AnalyticsView API_BASE={API_BASE} predictedBill={predictedBill} />
        ) : activeTab === 'manual-prediction' ? (
          <ManualPredictionView API_BASE={API_BASE} />
        ) : activeTab === 'devices' ? (
          <DevicesView API_BASE={API_BASE} />
        ) : activeTab === 'settings' ? (
          <SettingsView API_BASE={API_BASE} />
        ) : (
          <div className="p-8 text-center py-20">
            <h2 className="text-2xl font-bold text-slate-500">Section Under Development</h2>
            <p className="text-slate-600 mt-2">Coming soon in the next update.</p>
          </div>
        )}
      </main>
    </div>
  )
}

function DashboardView({ currentPower, unitsConsumed, currentClockTime, predictedBill, readings, applianceUsage, appliances, toggleAppliance, alerts, latestReading, settings, fullDataset }) {
  const [loading, setLoading] = useState(false);
  const [chartData, setChartData] = useState([]);
  const [intervalFilter, setIntervalFilter] = useState('1m');

  useEffect(() => {
    // 1. Determine & Use FULL DATASET (MANDATORY)
    const sourceData = fullDataset || window.fullDataset || readings || [];
    if (!sourceData || sourceData.length === 0) {
      setChartData([]);
      return;
    }

    setLoading(true);
    setChartData([]);

    // 2. Filter ONLY TODAY (00:00 -> NOW)
    const getTodayData = (data) => {
      const now = new Date();
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);

      return data.filter(d => {
        let time;
        if (d.timestamp) {
           time = new Date(d.timestamp);
        } else if (d.Date && d.Time) {
           time = new Date(`${d.Date} ${d.Time}`);
        } else {
           const timeStr = d.ActualTime || d.Time || "00:00:00";
           const [h, m, s] = timeStr.split(':');
           time = new Date();
           time.setHours(parseInt(h, 10), parseInt(m || 0, 10), parseInt(s || 0, 10), 0);
        }
        return time >= startOfDay && time <= now;
      });
    };

    const todayData = getTodayData(sourceData);

    // DEBUG CHECK (MANDATORY)
    console.log("First data point:", todayData[0]);

    if (todayData.length === 0) {
       setLoading(false);
       return;
    }

    // 3. Apply Interval Logic AFTER Filtering
    const processDataByInterval = (data, interval) => {
      if (interval === '1m') return data;

      const now = new Date();
      const startOfDay = new Date(now);
      startOfDay.setHours(0, 0, 0, 0);

      let stepMs = 60 * 1000; // default 1m but normally handled above
      if (interval === '30m') stepMs = 30 * 60 * 1000;
      if (interval === '1h') stepMs = 60 * 60 * 1000;

      // Group data into time buckets robustly
      const buckets = {};
      data.forEach(d => {
        let time;
        if (d.timestamp) {
           time = new Date(d.timestamp);
        } else if (d.Date && d.Time) {
           time = new Date(`${d.Date} ${d.Time}`);
        } else {
           const timeStr = d.ActualTime || d.Time || "00:00:00";
           const [h, m, s] = timeStr.split(':');
           time = new Date();
           time.setHours(parseInt(h, 10), parseInt(m || 0, 10), parseInt(s || 0, 10), 0);
        }
        
        // Find bucket aligned exactly to 12:00 AM
        const timestamp = time.getTime();
        const bucketStart = Math.floor((timestamp - startOfDay.getTime()) / stepMs) * stepMs + startOfDay.getTime();
        
        if (!buckets[bucketStart]) buckets[bucketStart] = [];
        buckets[bucketStart].push(d);
      });

      const processed = [];
      let currentIntervalStart = startOfDay.getTime();
      const endTime = now.getTime();

      // Ensure the timeline perfectly spans from 12:00 AM to Current Time
      while (currentIntervalStart <= endTime) {
        const chunk = buckets[currentIntervalStart] || [];
        
        let powerAvg = 0;
        if (chunk.length > 0) {
           const sum = chunk.reduce((acc, curr) => acc + (curr.total_power || curr.Total_Power_kW || 0), 0);
           powerAvg = sum / chunk.length;
        }

        const bucketDate = new Date(currentIntervalStart);
        const hh = String(bucketDate.getHours()).padStart(2, '0');
        const mm = String(bucketDate.getMinutes()).padStart(2, '0');
        
        processed.push({
          ActualTime: `${hh}:${mm}:00`, 
          total_power: parseFloat(powerAvg.toFixed(2))
        });

        currentIntervalStart += stepMs;
      }
      return processed;
    };

    const processedData = processDataByInterval(todayData, intervalFilter);

    // 4. Stream data
    const totalPoints = processedData.length;
    const pointsPerTick = Math.max(1, Math.ceil(totalPoints / 50)); 
    let currentIndex = 0;

    const streamInterval = setInterval(() => {
      currentIndex += pointsPerTick;
      const currentData = processedData.slice(0, currentIndex);
      setChartData(currentData);

      if (currentIndex >= totalPoints) {
        clearInterval(streamInterval);
        setLoading(false);
      }
    }, 20);

    return () => clearInterval(streamInterval);
  }, [readings, fullDataset, intervalFilter]);

  return (
    <section className="p-8 animate-in fade-in duration-700">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight leading-none mb-2">Energy Overview</h2>
          <p className="text-slate-400">Monitoring consumption patterns for March 2026</p>
        </div>
        <div className="flex items-center gap-2 bg-slate-900/50 p-1 rounded-xl border border-slate-800/50">
          <button className="px-4 py-2 text-xs font-semibold bg-blue-600 text-white rounded-lg shadow-lg shadow-blue-500/20">LIVE</button>
          <button className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors">DAILY</button>
          <button className="px-4 py-2 text-xs font-semibold text-slate-400 hover:text-white transition-colors">MONTHLY</button>
        </div>
      </div>

      {/* Quick Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard label="Live Usage" value={currentPower} unit="kW" subtext="Real-time load" icon={<Activity size={24} />} color="blue" />
        <StatCard label="Units Consumed" value={unitsConsumed} unit="kWh" subtext="Running total" icon={<Zap size={24} />} color="purple" />
        <StatCard label="Current Time" value={currentClockTime} unit="" subtext="Latest sync" icon={<Clock size={24} />} color="orange" />
        <StatCard 
          label="Peak Load" 
          value={latestReading ? latestReading.peak_load : '0.00'} 
          unit="kW" 
          subtext={latestReading ? latestReading.peak_appliances : 'None'} 
          icon={<Zap size={24} />} color="emerald" 
        />
      </div>

      {/* Primary Area Chart Full Width */}
      <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-8 backdrop-blur-sm group mb-8">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-xl font-bold text-white mb-1">Consumption Flow</h3>
              <div className="flex items-center gap-2 text-slate-400 text-sm z-10">
                <Clock size={14} />
                <span>Updated every:</span>
                <select 
                  value={intervalFilter} 
                  onChange={(e) => setIntervalFilter(e.target.value)}
                  className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-2 py-1 outline-none cursor-pointer hover:border-blue-500 transition-colors focus:ring-2 focus:ring-blue-500/50"
                >
                  <option value="1m">1m</option>
                  <option value="30m">30m</option>
                  <option value="1h">1h</option>
                </select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-blue-500"></div>
                <span className="text-xs font-medium text-slate-300 uppercase tracking-widest">Active Power</span>
              </div>
            </div>
          </div>

          <div className="h-[350px] w-full mt-4 relative">
            {loading && (
              <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 z-10 flex flex-col items-center justify-center pointer-events-none transition-opacity duration-300">
                 <div className="w-8 h-8 rounded-full border-t-2 border-b-2 border-blue-500 animate-spin mb-3 shadow-[0_0_15px_rgba(59,130,246,0.5)]"></div>
                 <p className="text-sm font-semibold text-blue-400 tracking-wider drop-shadow-[0_0_5px_rgba(0,0,0,0.8)]">Loading consumption data...</p>
              </div>
            )}
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={chartData}>
                <defs>
                  <linearGradient id="colorPower" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} opacity={0.3} />
                <XAxis
                  dataKey="ActualTime"
                  stroke="#475569"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickLine={false}
                  axisLine={false}
                  interval="preserveStartEnd"
                  minTickGap={30}
                />
                <YAxis
                  stroke="#475569"
                  tick={{ fill: '#64748b', fontSize: 10 }}
                  tickLine={false}
                  domain={['dataMin', 'dataMax + 1']}
                  axisLine={false}
                  tickFormatter={(val) => `${val.toFixed(2)} kW`}
                  width={75}
                />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.5)' }}
                  itemStyle={{ color: '#3b82f6', fontWeight: 'bold' }}
                />
                <Area
                  type="monotone"
                  dataKey="total_power"
                  stroke="#3b82f6"
                  strokeWidth={3}
                  fillOpacity={1}
                  fill="url(#colorPower)"
                  animationDuration={300}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: Appliance Usage */}
        <div className="lg:col-span-6 bg-slate-900/40 border border-white/5 rounded-[2rem] p-8 backdrop-blur-sm">
          <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-2"><LayoutDashboard size={20} className="text-blue-400" /> Appliance Usage</h3>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={applianceUsage} layout="vertical">
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" stroke="#64748b" fontSize={12} tickLine={false} axisLine={false} width={80} />
                <Tooltip cursor={{ fill: 'transparent' }} contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }} itemStyle={{ color: '#818cf8', fontWeight: 'bold' }} />
                <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={24}>
                  {applianceUsage.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-4 mt-6">
            {applianceUsage.map((item, idx) => (
              <div key={idx} className="flex justify-between items-center bg-slate-800/20 p-3.5 rounded-xl border border-slate-800/50 group hover:border-blue-500/30 transition-all duration-300">
                <div className="flex items-center gap-3">
                  <div className="w-2.5 h-2.5 rounded-full shadow-lg" style={{ backgroundColor: item.color }}></div>
                  <span className="text-sm font-medium text-slate-300 whitespace-nowrap">{item.name}</span>
                </div>
                <span className="text-sm font-black text-white">{Math.max(0, item.value).toFixed(2)} kW</span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Security Log */}
        <div className="lg:col-span-6 bg-slate-900/40 border border-white/5 rounded-[2rem] p-8 overflow-hidden relative">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Security Log</h3>
            <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Auto monitoring</span>
          </div>
          <div className="space-y-3">
            {alerts.length === 0 ? (
              <div className="text-center py-12">
                <div className="w-12 h-12 bg-emerald-500/10 rounded-full flex items-center justify-center mx-auto mb-4 border border-emerald-500/20">
                  <ShieldCheck className="text-emerald-400" size={20} />
                </div>
                <p className="text-slate-500 text-sm">No critical alerts detected</p>
              </div>
            ) : (
              alerts.map((alert, i) => {
                const config = {
                  danger:   { bg: 'bg-red-500/5', border: 'border-red-500/20', iconBg: 'bg-red-500/10', text: 'text-red-400', Icon: ShieldAlert },
                  warning:  { bg: 'bg-yellow-500/5', border: 'border-yellow-500/20', iconBg: 'bg-yellow-500/10', text: 'text-yellow-400', Icon: AlertTriangle },
                  info:     { bg: 'bg-emerald-500/5', border: 'border-emerald-500/20', iconBg: 'bg-emerald-500/10', text: 'text-emerald-400', Icon: Info }
                }[alert.type] || { bg: 'bg-slate-500/5', border: 'border-slate-500/20', iconBg: 'bg-slate-500/10', text: 'text-slate-400', Icon: Info };
                
                return (
                  <div key={i} className={`flex gap-3 p-3 rounded-xl ${config.bg} border ${config.border} items-start`}>
                    <div className={`flex-shrink-0 w-8 h-8 rounded-lg ${config.iconBg} flex items-center justify-center mt-0.5`}>
                      <config.Icon className={config.text} size={16} />
                    </div>
                    <div>
                      <p className="text-sm font-bold text-white">{alert.message}</p>
                      <p className="text-[10px] text-slate-400 mt-0.5 uppercase font-bold tracking-wider">{new Date(alert.timestamp).toLocaleTimeString()}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </section>
  )
}

function AnalyticsView({ API_BASE }) {
  const [data, setData] = useState(null);

  useEffect(() => {
    const fetchAnalytics = async () => {
      try {
        const res = await fetch(`${API_BASE}/analytics`);
        if (res.ok) setData(await res.json());
      } catch (err) {}
    };
    fetchAnalytics();
    const interval = setInterval(fetchAnalytics, 5000);
    return () => clearInterval(interval);
  }, [API_BASE]);

  if (!data) return (
     <div className="p-8 flex items-center justify-center h-full">
         <div className="w-8 h-8 rounded-full border-t-2 border-indigo-500 animate-spin"></div>
     </div>
  );

  return (
    <section className="p-8 animate-in slide-in-from-right duration-700">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white tracking-tight leading-none mb-2">Financial Intelligence</h2>
        <p className="text-slate-400">Deep dive into your predictive bill analysis and efficiency metrics</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Left Column: Flow + Cost Breakdown */}
        <div className="xl:col-span-8 space-y-6">
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900/80 border border-indigo-500/20 rounded-[2rem] p-6 backdrop-blur-md relative overflow-hidden">
               <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 blur-[40px] rounded-full -z-0"></div>
               <div className="relative z-10">
                 <div className="flex justify-between items-start mb-4">
                   <div className="flex items-center gap-2">
                     <TrendingUp className="text-indigo-400 w-5 h-5" />
                     <h3 className="text-xs font-black text-indigo-300 uppercase tracking-widest">Predicted Bill</h3>
                   </div>
                   <div className={`px-2 py-1 rounded-md text-[10px] font-bold ${data.change_percent > 0 ? 'bg-red-500/10 text-red-400 border border-red-500/20' : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'}`}>
                     {data.change_percent > 0 ? '+' : ''}{data.change_percent.toFixed(1)}% vs Prev
                   </div>
                 </div>
                 <p className="text-5xl font-black text-white bg-clip-text text-transparent bg-gradient-to-br from-white to-slate-400">
                   ₹{data.predicted_bill.toFixed(2)}
                 </p>
                 <div className="mt-4 pt-4 border-t border-indigo-500/20 grid grid-cols-2 gap-4">
                   <div>
                     <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Max Bound</p>
                     <p className="text-sm font-bold text-slate-300">₹{data.confidence_range.max.toFixed(2)}</p>
                   </div>
                   <div>
                     <p className="text-[10px] text-slate-500 uppercase tracking-widest font-bold mb-1">Min Bound</p>
                     <p className="text-sm font-bold text-slate-300">₹{data.confidence_range.min.toFixed(2)}</p>
                   </div>
                 </div>
               </div>
            </div>

            <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm">
              <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-widest">Forecast Scenarios</h3>
              <div className="space-y-4">
                <div className="flex justify-between items-center p-3 rounded-xl bg-slate-800/30 border border-slate-700/50">
                   <div className="flex items-center gap-3">
                     <div className="w-2 h-2 rounded-full bg-blue-400"></div>
                     <span className="text-sm font-medium text-slate-300">Base Scenario</span>
                   </div>
                   <span className="text-sm font-bold text-white">₹{data.forecast.normal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
                   <div className="flex items-center gap-3">
                     <div className="w-2 h-2 rounded-full bg-emerald-400"></div>
                     <span className="text-sm font-medium text-emerald-300">-10% Usage</span>
                   </div>
                   <span className="text-sm font-bold text-emerald-400">₹{data.forecast.reduced_10_percent.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center p-3 rounded-xl bg-red-500/10 border border-red-500/20">
                   <div className="flex items-center gap-3">
                     <div className="w-2 h-2 rounded-full bg-red-400"></div>
                     <span className="text-sm font-medium text-red-300">+10% Usage</span>
                   </div>
                   <span className="text-sm font-bold text-red-400">₹{data.forecast.increased_10_percent.toFixed(2)}</span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-8 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-8">
              <h3 className="text-xl font-bold text-white">Prediction Trend</h3>
              <span className="text-xs text-slate-500 uppercase font-bold tracking-widest px-2 py-1 bg-black/20 rounded-md">Last {data.bill_history.length} cycles</span>
            </div>
            <div className="h-[250px] w-full mt-4">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={data.bill_history}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} opacity={0.3} />
                  <XAxis dataKey="name" stroke="#475569" tickLine={false} axisLine={false} tick={{ fontSize: 10 }} />
                  <YAxis stroke="#475569" domain={['dataMin - 100', 'dataMax + 100']} tickLine={false} axisLine={false} tickFormatter={(v) => `₹${v.toFixed(0)}`} width={60} tick={{ fontSize: 10 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px' }}
                    itemStyle={{ color: '#818cf8', fontWeight: 'bold' }}
                    formatter={(value) => [`₹${parseFloat(value).toFixed(2)}`, 'Cost']}
                  />
                  <Line type="monotone" dataKey="value" stroke="#818cf8" strokeWidth={3} dot={false} animationDuration={500} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Right Column: Breakdown & Insights */}
        <div className="xl:col-span-4 space-y-6">
          <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold text-white mb-6 uppercase tracking-widest flex items-center gap-2">
              <Calculator size={16} className="text-blue-400"/>
              Cost Breakdown
            </h3>
            <div className="space-y-4">
              {['AC', 'TV', 'Fan', 'Others'].map((key) => {
                const colors = {
                    AC: 'bg-indigo-500', TV: 'bg-emerald-500', Fan: 'bg-blue-500', Others: 'bg-orange-500'
                };
                const cost = data.breakdown[key] || 0;
                const totalCost = Object.values(data.breakdown).reduce((a,b)=>a+b,0) || 1;
                const pct = (cost / totalCost) * 100;
                
                return (
                  <div key={key}>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-sm font-medium text-slate-300">{key === 'Others' ? 'Residual/Others' : key}</span>
                      <span className="text-sm font-bold text-white">₹{cost.toFixed(2)}</span>
                    </div>
                    <div className="w-full bg-slate-800/50 h-2.5 rounded-full overflow-hidden">
                      <div className={`h-full rounded-full transition-all duration-1000 ${colors[key]}`} style={{ width: `${pct}%` }}></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest flex items-center gap-2">
              <Zap size={16} className="text-yellow-400"/> Intelligence
            </h3>
            <div className="space-y-3">
              {data.insights.length > 0 ? data.insights.map((ins, i) => (
                <div key={i} className="bg-blue-500/10 border border-blue-500/20 text-blue-200 p-3 rounded-xl text-xs font-medium leading-relaxed">
                  {ins}
                </div>
              )) : (
                <p className="text-xs text-slate-500">Normal operations, no specific insights.</p>
              )}
            </div>
          </div>

          <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold text-white mb-4 uppercase tracking-widest flex items-center gap-2">
              <ShieldAlert size={16} className="text-red-400"/> Alerts
            </h3>
            <div className="space-y-3">
              {data.alerts.length > 0 ? data.alerts.map((alt, i) => {
                const colorMap = {
                  danger: { bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-200', dot: 'bg-red-400' },
                  warning: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', text: 'text-yellow-200', dot: 'bg-yellow-400' },
                  info: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-200', dot: 'bg-emerald-400' }
                };
                const style = colorMap[alt.type] || colorMap.info;
                return (
                  <div key={i} className={`${style.bg} border ${style.border} ${style.text} p-3 rounded-xl text-xs font-medium leading-relaxed flex items-center gap-2`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${style.dot} flex-shrink-0 animate-ping`}></span> {alt.message}
                  </div>
                );
              }) : (
                <div className="bg-black/20 border border-white/5 text-slate-500 p-4 rounded-xl text-xs flex justify-center items-center gap-2">
                  <ShieldCheck size={16} className="text-emerald-500/50" /> System Stable
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function NavItem({ icon, label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all duration-300 ${active
        ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20 font-semibold'
        : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900/50'
        }`}
    >
      {icon}
      <span className="text-sm">{label}</span>
    </button>
  )
}

function StatCard({ label, value, unit, subtext, icon, color }) {
  const colorStyles = {
    blue: "from-blue-500/20 to-blue-600/5 border-blue-500/20 text-blue-400 shadow-blue-500/5",
    purple: "from-purple-500/20 to-purple-600/5 border-purple-500/20 text-purple-400 shadow-purple-500/5",
    orange: "from-orange-500/20 to-orange-600/5 border-orange-500/20 text-orange-400 shadow-orange-500/5",
    emerald: "from-emerald-500/20 to-emerald-600/5 border-emerald-500/20 text-emerald-400 shadow-emerald-500/5",
  }

  return (
    <div className={`bg-gradient-to-br ${colorStyles[color]} border rounded-[2rem] p-6 backdrop-blur-md transition-transform hover:-translate-y-1 duration-300 group shadow-lg`}>
      <div className="flex items-start justify-between mb-6">
        <div className="p-2 transition-transform group-hover:scale-110 duration-500">
          {icon}
        </div>
        <div className="w-8 h-8 rounded-full border border-white/10 flex items-center justify-center">
          <TrendingUp size={14} className="opacity-50" />
        </div>
      </div>
      <div>
        <div className="flex items-baseline gap-1">
          <span className="text-3xl font-black text-white">{value}</span>
          <span className="text-sm font-bold opacity-60 uppercase">{unit}</span>
        </div>
        <p className="text-xs font-bold uppercase tracking-widest mt-2 opacity-50">{label}</p>
        <p className="text-[10px] mt-1 text-slate-400">{subtext}</p>
      </div>
    </div>
  )
}

// Icon fallbacks for the control grid
function Snowflake({ size, className }) { return <Droplets size={size} className={className} /> }

function ManualPredictionView({ API_BASE }) {
  const [formData, setFormData] = useState({
    Fan: 0, Refrigerator: 0, AC: 0, TV: 0,
    Monitor: 0, MotorPump: 0, WashingMachine: 0, Microwave: 0, Heater: 0,
    month: 1, city: 'Chennai', provider: 'TNPDCL'
  });
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const appliances = [
    { key: 'Fan', label: 'Fan' },
    { key: 'AC', label: 'Air Conditioner (AC)' },
    { key: 'TV', label: 'Television (TV)' },
    { key: 'Refrigerator', label: 'Refrigerator' },
    { key: 'WashingMachine', label: 'Washing Machine' },
    { key: 'Heater', label: 'Heater' },
    { key: 'MotorPump', label: 'Motor Pump' },
    { key: 'Microwave', label: 'Microwave' },
    { key: 'Monitor', label: 'Monitor' }
  ];

  const cities = ['Chennai', 'Hyderabad', 'Mumbai', 'Delhi', 'Bangalore'];
  const companies = [
    { value: 'TNPDCL', label: 'Tamil Nadu Power (TNPDCL)' },
    { value: 'TNEB', label: 'TNEB (Tamil Nadu Electricity Board)' },
    { value: 'Tata Power', label: 'Tata Power' },
    { value: 'BESCOM', label: 'BESCOM (Bangalore Electricity Supply Company)' },
    { value: 'Adani Electricity Mumbai', label: 'Adani Electricity Mumbai' }
  ];

  const handlePredict = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/predict_manual`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if(data.error) throw new Error(data.error);
      setPrediction(data.predicted_bill);
    } catch(err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAppChange = (key, val) => {
    let limit = parseInt(val);
    if(isNaN(limit)) limit = 0;
    if(limit < 0) limit = 0;
    if(limit > 24) limit = 24;
    setFormData({...formData, [key]: limit});
  };

  return (
    <section className="p-8 animate-in fade-in duration-700">
      <div className="mb-8">
        <h2 className="text-3xl font-bold text-white tracking-tight leading-none mb-2">Manual Electricity Bill Prediction</h2>
        <p className="text-slate-400">Estimate your bill by manually providing expected usage</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-slate-900/40 border border-white/5 rounded-[2rem] p-8 backdrop-blur-sm">
          <form onSubmit={handlePredict} className="space-y-8">
            <div>
              <h3 className="text-xl font-bold text-white mb-4">Appliances (Hours per day)</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {appliances.map(app => (
                  <div key={app.key} className="flex flex-col gap-2">
                    <label className="text-sm text-slate-400 font-medium">
                      {app.label}
                    </label>
                    <input 
                      type="number" min="0" max="24"
                      value={formData[app.key] || ''}
                      onChange={(e) => handleAppChange(app.key, e.target.value)}
                      onBlur={(e) => { if(e.target.value === '') handleAppChange(app.key, 0) }}
                      className="bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none transition-colors"
                      placeholder="0"
                    />
                  </div>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-4 border-t border-slate-800">
              <div className="flex flex-col gap-2">
                <label className="text-sm text-slate-400 font-medium">Month</label>
                <select 
                  value={formData.month}
                  onChange={(e) => setFormData({...formData, month: parseInt(e.target.value)})}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                >
                  {[...Array(12)].map((_, i) => <option key={i+1} value={i+1}>Month {i+1}</option>)}
                </select>
              </div>
              
              <div className="flex flex-col gap-2">
                <label className="text-sm text-slate-400 font-medium">City</label>
                <select 
                  value={formData.city}
                  onChange={(e) => setFormData({...formData, city: e.target.value})}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                >
                  {cities.map(city => <option key={city} value={city}>{city}</option>)}
                </select>
              </div>

              <div className="flex flex-col gap-2">
                <label className="text-sm text-slate-400 font-medium">Electricity Company</label>
                <select 
                  value={formData.provider}
                  onChange={(e) => setFormData({...formData, provider: e.target.value})}
                  className="bg-slate-800/50 border border-slate-700 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none"
                >
                  {companies.map(comp => <option key={comp.value} value={comp.value}>{comp.label}</option>)}
                </select>
              </div>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-500 hover:to-indigo-500 text-white font-bold py-4 rounded-xl shadow-lg shadow-blue-500/25 transition-all text-lg tracking-wide disabled:opacity-50"
            >
              {loading ? 'Processing Model...' : 'Predict Electricity Bill'}
            </button>
          </form>
        </div>

        <div className="lg:col-span-4">
          <div className="bg-gradient-to-br from-indigo-900/40 to-slate-900/80 border border-indigo-500/20 rounded-[2rem] p-8 backdrop-blur-md sticky top-32">
            <Calculator size={32} className="text-indigo-400 mb-6" />
            <h4 className="text-xl font-bold text-white mb-2">Prediction Results</h4>
            
            {error ? (
               <div className="bg-red-500/10 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm">
                 {error}
               </div>
            ) : prediction !== null ? (
              <div className="animate-in slide-in-from-bottom-4 duration-500 mt-6">
                <p className="text-sm text-indigo-200 mb-1 uppercase tracking-widest font-semibold">Predicted Monthly Bill</p>
                <p className="text-5xl font-black text-white bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-400">
                  ₹ {prediction.toLocaleString()}
                </p>
                
                <div className="mt-8 space-y-4">
                  <div className="flex justify-between items-center pb-4 border-b border-indigo-500/20">
                    <span className="text-slate-400 text-sm font-medium">Calculation Type</span>
                    <span className="text-white text-sm font-semibold">RandomForest Model</span>
                  </div>
                  <div className="flex justify-between items-center pb-4 border-b border-indigo-500/20">
                    <span className="text-slate-400 text-sm font-medium">Provider</span>
                    <span className="text-white text-sm font-semibold text-right max-w-[150px]">{companies.find(c => c.value === formData.provider)?.label || formData.provider}</span>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-slate-400 text-sm font-medium">Location</span>
                    <span className="text-white text-sm font-semibold">{formData.city}</span>
                  </div>
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-400 mt-4 leading-relaxed">
                Fill out the expected daily appliance usage hours and provider details, then compute the AI prediction.
              </p>
            )}
            
          </div>
        </div>
      </div>
    </section>
  )
}

function DevicesView({ API_BASE }) {
  const [data, setData] = useState(null)

  useEffect(() => {
    let lastTimestamp = 0;
    const fetchDevices = async () => {
      try {
        const res = await fetch(`${API_BASE}/devices/realtime`)
        if (res.ok) {
          const json = await res.json()
          if (!json.timestamp || json.timestamp !== lastTimestamp) {
            lastTimestamp = json.timestamp;
            setData(json)
          }
        }
      } catch (err) {}
    }
    fetchDevices()
    const int = setInterval(fetchDevices, 60000)
    return () => clearInterval(int)
  }, [API_BASE])

  const toggle = async (device, state) => {
    try {
      await fetch(`${API_BASE}/devices/toggle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ device, state: !state })
      })
      setData(prev => ({
         ...prev,
         state: {
           ...prev.state,
           [device === 'AC' ? 'AirConditioner' : device === 'TV' ? 'Television' : device]: !state
         }
      }))
      // Resync instantly from backend loop catch gracefully
      setTimeout(async () => {
         const res = await fetch(`${API_BASE}/devices/realtime`)
         if(res.ok) setData(await res.json())
      }, 1500)
    } catch(err) {}
  }

  if (!data) return (
     <div className="p-8 flex items-center justify-center h-full">
         <div className="w-8 h-8 rounded-full border-t-2 border-blue-500 animate-spin"></div>
     </div>
  )

  const pieData = Object.entries(data.appliances)
    .map(([key, val]) => {
      const isOn = data.state[key === 'AC' ? 'AirConditioner' : key === 'TV' ? 'Television' : key] !== false;
      return { name: key, value: parseFloat(val.toFixed(2)), isOn };
    });
  
  const DEVICE_COLORS = {
    AC: '#6366f1', Fan: '#22c55e', TV: '#f97316', 
    Refrigerator: '#06b6d4', Heater: '#ef4444', WashingMachine: '#a855f7',
    Microwave: '#f59e0b', Monitor: '#3b82f6', MotorPump: '#ec4899', Others: '#9ca3af'
  };
  
  const maxConsumption = Math.max(...pieData.map(d => d.value), 0);
  const highestDevice = pieData.find(d => d.value === maxConsumption && d.value > 0)?.name;

  return (
    <section className="p-8 animate-in fade-in duration-700">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight leading-none mb-2">Device Control Panel</h2>
          <p className="text-slate-400">Real-time appliance monitoring and management</p>
        </div>
        <div className="text-right bg-slate-900/40 p-4 rounded-[1.5rem] border border-white/5">
          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">Live Aggregation</p>
          <div className="flex items-center gap-2">
            <Zap size={16} className="text-yellow-400" />
            <p className="text-3xl font-black text-white">{data.total_power.toFixed(2)} <span className="text-lg opacity-50">kW</span></p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-9 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 auto-rows-max">
           {['AC', 'Fan', 'TV', 'Refrigerator', 'Heater', 'WashingMachine'].map(dev => {
             const trueDev = dev === 'AC' ? 'AirConditioner' : dev === 'TV' ? 'Television' : dev;
             const isOn = data.state[trueDev];
             const usage = data.appliances[dev] || 0;
             const pct = data.percentages[dev] || 0;
             const cost = data.predicted_bill ? (pct / 100) * data.predicted_bill : 0;
             
             return (
               <div key={dev} className={`border rounded-[2rem] p-6 backdrop-blur-md transition-all duration-300 relative group overflow-hidden ${isOn ? 'bg-gradient-to-br from-blue-900/20 to-slate-900/40 border-blue-500/20' : 'bg-slate-900/40 border-white/5'}`}>
                 <div className="flex justify-between items-start mb-6 z-10 relative">
                   <div>
                     <h3 className="text-xl font-bold text-white tracking-wide">{dev === 'WashingMachine' ? 'Washing Machine' : dev}</h3>
                     <div className="flex items-center gap-2 mt-2">
                       <span className={`relative flex h-2.5 w-2.5 mr-1`}>
                         {isOn && <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>}
                         <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isOn ? 'bg-emerald-500' : 'bg-slate-600'}`}></span>
                       </span>
                       <span className="text-[10px] font-bold uppercase tracking-widest text-slate-400">{isOn ? 'Connected' : 'Standby'}</span>
                     </div>
                   </div>
                   <button onClick={() => toggle(dev, isOn)} className={`w-12 h-6 rounded-full transition-all duration-300 p-1 flex ${isOn ? 'bg-blue-500 justify-end' : 'bg-slate-700 justify-start focus:outline-none'}`}>
                     <div className="w-4 h-4 bg-white rounded-full shadow-sm"></div>
                   </button>
                 </div>
                 
                 <div className="grid grid-cols-2 gap-y-5 gap-x-4 z-10 relative">
                    <div className="bg-black/20 p-3 rounded-xl">
                      <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black mb-1">Instant Load</p>
                      <p className="text-base font-bold text-white transition-all">{usage.toFixed(2)} kW</p>
                    </div>
                    <div className="bg-black/20 p-3 rounded-xl">
                      <p className="text-[9px] text-slate-500 uppercase tracking-widest font-black mb-1">Grid Impact</p>
                      <p className="text-base font-bold text-blue-400">{pct.toFixed(1)}%</p>
                    </div>
                    <div className="col-span-2 bg-gradient-to-r from-emerald-500/10 to-transparent p-3 rounded-xl border-l-[3px] border-emerald-500/50">
                      <p className="text-[9px] text-emerald-500/70 uppercase tracking-widest font-black mb-1">Est. Monthly Cost Share</p>
                      <p className="text-xl font-black text-emerald-400 transition-all">₹{cost.toFixed(2)}</p>
                    </div>
                 </div>

                 {isOn && <div className="absolute top-0 right-0 w-32 h-32 bg-blue-500/10 blur-[40px] rounded-full -z-0"></div>}
               </div>
             )
           })}
        </div>
        
        <div className="lg:col-span-3 space-y-6">
          <div className="bg-gradient-to-br from-indigo-900/60 to-slate-900/90 border border-indigo-500/30 rounded-[2rem] p-8 backdrop-blur-md shadow-2xl relative overflow-hidden">
             <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-500/10 blur-[50px] rounded-full -z-0"></div>
             <div className="relative z-10">
               <div className="flex items-center gap-3 mb-2">
                 <Calculator className="text-indigo-400 w-5 h-5" />
                 <h3 className="text-xs font-black text-indigo-300/80 uppercase tracking-widest">Model Prediction</h3>
               </div>
               <p className="text-4xl font-black text-white mt-4 bg-clip-text text-transparent bg-gradient-to-br from-white to-slate-400">₹{data.predicted_bill.toFixed(2)}</p>
               <div className="mt-4 flex items-center gap-2">
                 <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                 <p className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">Syncing natively with pipeline</p>
               </div>
             </div>
          </div>



          <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm">
            <h3 className="text-sm font-bold text-white mb-4 flex items-center gap-2 uppercase tracking-widest"><ShieldAlert size={14} className="text-red-400"/> System Alerts</h3>
            {data.alerts.length > 0 ? (
              <div className="space-y-3">
                 {data.alerts.map((alt, i) => {
                    const colorMap = {
                      danger: { bg: 'bg-red-500/10', border: 'border-red-500/20', text: 'text-red-200', dot: 'bg-red-400' },
                      warning: { bg: 'bg-yellow-500/10', border: 'border-yellow-500/20', text: 'text-yellow-200', dot: 'bg-yellow-400' },
                      info: { bg: 'bg-emerald-500/10', border: 'border-emerald-500/20', text: 'text-emerald-200', dot: 'bg-emerald-400' }
                    };
                    const style = colorMap[alt.type] || colorMap.info;
                    return (
                      <div key={i} className={`${style.bg} border ${style.border} ${style.text} p-4 rounded-xl text-xs font-medium leading-relaxed flex items-start gap-3 shadow-sm`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${style.dot} mt-1.5 flex-shrink-0 animate-ping`}></span> {alt.message}
                      </div>
                    );
                 })}
              </div>
            ) : (
              <div className="text-center py-8 bg-black/10 rounded-xl border border-white/5">
                <div className="w-10 h-10 rounded-full bg-emerald-500/10 flex items-center justify-center mx-auto mb-3">
                  <ShieldCheck size={20} className="text-emerald-500" />
                </div>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">Zero Threats</p>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="mt-8 bg-slate-900/40 border border-white/5 rounded-[2rem] p-10 backdrop-blur-sm flex flex-col items-center w-full">
        <h3 className="text-xl font-bold text-white mb-6 flex items-center gap-3 uppercase tracking-widest"><Zap size={20} className="text-yellow-400"/> Device Power Distribution</h3>
        <div className="w-full h-[400px]">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie 
                data={pieData} 
                cx="50%" 
                cy="50%" 
                innerRadius={120} 
                outerRadius={180} 
                paddingAngle={6}
                minAngle={15}
                dataKey="value" 
                stroke="none"
              >
                {pieData.map((entry, index) => {
                  const isHighest = entry.name === highestDevice;
                  const color = DEVICE_COLORS[entry.name] || '#9ca3af';
                  const opacity = !entry.isOn ? 0.2 : (isHighest ? 1 : 0.6);
                  return (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={color} 
                      opacity={opacity}
                      stroke={isHighest ? '#ffffff' : 'none'}
                      strokeWidth={isHighest ? 2 : 0}
                    />
                  )
                })}
              </Pie>
              <Tooltip 
                contentStyle={{ backgroundColor: '#0f172a', border: '1px solid #334155', borderRadius: '12px', boxShadow: '0 10px 25px -5px rgba(0, 0, 0, 0.5)' }} 
                itemStyle={{ color: '#818cf8', fontWeight: 'bold' }} 
                formatter={(value, name, props) => [`${value} kW (${(props.percent * 100).toFixed(1)}%)`, name]} 
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        
        <div className="mt-10 grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 w-full px-4">
          {pieData.map((entry, idx) => {
             const isHighest = entry.name === highestDevice;
             const color = DEVICE_COLORS[entry.name] || '#9ca3af';
             const pct = data.percentages[entry.name] || 0;
             return (
                <div key={idx} className={`flex flex-col items-center justify-center p-4 rounded-[1.5rem] border backdrop-blur-sm ${isHighest ? 'border-orange-500/50 bg-orange-500/10 shadow-[0_0_15px_rgba(249,115,22,0.15)]' : 'border-slate-800/50 bg-slate-900/40'} ${!entry.isOn ? 'opacity-40 grayscale' : ''} transition-all duration-300`}>
                   <div className="flex items-center gap-3 mb-1.5">
                      <span className="w-4 h-4 rounded-full shadow-lg" style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}80` }}></span>
                      <span className="text-base font-bold text-white whitespace-nowrap">{entry.name} <span className="text-slate-400 ml-1">({pct.toFixed(0)}%)</span></span>
                   </div>
                   {isHighest && <span className="text-[10px] uppercase font-black tracking-widest text-orange-400 mt-1 animate-pulse">🔥 Highest Usage</span>}
                   {!entry.isOn && <span className="text-[10px] uppercase font-black tracking-widest text-slate-500 mt-1">Standby</span>}
                </div>
             )
          })}
        </div>
      </div>
    </section>
  )
}

function SettingsView({ API_BASE }) {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  const providers = ['TNPDCL', 'TNEB', 'Tata Power', 'BESCOM', 'Adani'];

  useEffect(() => {
    fetch(`${API_BASE}/settings`)
      .then(res => res.json())
      .then(data => setSettings(data))
      .catch(console.error);
  }, [API_BASE]);

  const saveSettings = async () => {
    setLoading(true);
    try {
      await fetch(`${API_BASE}/settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings)
      });
      setSuccessMsg('Settings saved successfully!');
      setTimeout(() => setSuccessMsg(''), 3000);
    } catch (err) {
      console.error(err);
    }
    setLoading(false);
  };

  const handleReset = async () => {
    if (window.confirm("Are you sure you want to reset system data? This will clear all history and arrays.")) {
      try {
        await fetch(`${API_BASE}/system/reset`, { method: 'POST' });
        alert("System Reset Complete!");
        window.location.reload();
      } catch (err) {
        console.error(err);
      }
    }
  };

  if (!settings) return <div className="p-8 text-slate-400">Loading settings...</div>;

  return (
    <section className="p-8 animate-in slide-in-from-right duration-700 max-w-5xl mx-auto">
      <div className="flex items-end justify-between mb-8">
        <div>
          <h2 className="text-3xl font-bold text-white tracking-tight mb-2">System Settings</h2>
          <p className="text-slate-400">Manage configuration, devices, and user preferences</p>
        </div>
        <button 
          onClick={saveSettings} 
          disabled={loading}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white font-bold rounded-xl transition-all shadow-lg shadow-blue-500/20 disabled:opacity-50"
        >
          <Settings size={18} />
          {loading ? 'Saving...' : 'Save Configuration'}
        </button>
      </div>

      {successMsg && (
        <div className="mb-6 p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl font-medium animate-in fade-in">
          {successMsg}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Profile & Provider */}
        <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm space-y-6">
           <h3 className="text-sm font-black text-slate-300 uppercase tracking-widest flex items-center gap-2"><Home size={16} className="text-blue-400"/> User Profile</h3>
           
           <div>
             <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Display Name</label>
             <input type="text" value={settings.user.name} onChange={e => setSettings({...settings, user: {...settings.user, name: e.target.value}})} className="w-full bg-[#020617] border border-slate-800 rounded-xl px-4 py-3 text-white focus:border-blue-500 outline-none" />
           </div>
           
           <div className="grid grid-cols-2 gap-4">
             <div>
               <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">City Focus</label>
               <input type="text" value={settings.user.city} onChange={e => setSettings({...settings, user: {...settings.user, city: e.target.value}})} className="w-full bg-[#020617] border border-slate-800 rounded-xl px-4 py-3 text-white" />
             </div>
             <div>
               <label className="block text-xs font-bold text-slate-500 uppercase tracking-widest mb-2">Electricity Provider</label>
               <select value={settings.provider} onChange={e => setSettings({...settings, provider: e.target.value})} className="w-full bg-[#020617] border border-slate-800 rounded-xl px-4 py-3 text-white outline-none">
                 {providers.map(p => <option key={p} value={p}>{p}</option>)}
               </select>
             </div>
           </div>
           
           <div className="grid grid-cols-2 gap-4 pt-4 border-t border-slate-800/50">
             <div>
               <label className="block text-xs font-bold text-indigo-400 uppercase tracking-widest mb-2">Base Unit Rate (₹)</label>
               <input type="number" value={settings.tariff.rate} onChange={e => setSettings({...settings, tariff: {...settings.tariff, rate: parseFloat(e.target.value)}})} className="w-full bg-[#020617] border border-slate-800 rounded-xl px-4 py-3 text-white" />
             </div>
             <div className="flex items-center justify-between bg-[#020617] border border-slate-800 rounded-xl px-4 py-3 mt-6">
               <span className="text-sm font-semibold text-slate-300">Slab Billing</span>
               <input type="checkbox" checked={settings.tariff.slab_billing} onChange={e => setSettings({...settings, tariff: {...settings.tariff, slab_billing: e.target.checked}})} className="w-5 h-5 accent-indigo-500" />
             </div>
           </div>
        </div>

        {/* Alerts & Intervals */}
        <div className="bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm space-y-6">
           <h3 className="text-sm font-black text-slate-300 uppercase tracking-widest flex items-center gap-2"><Bell size={16} className="text-red-400"/> Alerts & Triggers</h3>
           
           <div className="flex items-center justify-between p-4 bg-[#020617] border border-slate-800 rounded-xl">
             <div>
                <p className="font-bold text-white">Master Alerts Switch</p>
                <p className="text-xs text-slate-500">Enable or disable all notifications</p>
             </div>
             <input type="checkbox" checked={settings.alerts.enabled} onChange={e => setSettings({...settings, alerts: {...settings.alerts, enabled: e.target.checked}})} className="w-5 h-5 accent-red-500" />
           </div>
           
           <div className="space-y-3 opacity-90">
             <div className="flex items-center justify-between p-3 bg-slate-800/20 border border-slate-800/50 rounded-lg">
                <span className="text-sm text-slate-300 font-medium">Power Spike Detection</span>
                <input type="checkbox" checked={settings.alerts.spike} disabled={!settings.alerts.enabled} onChange={e => setSettings({...settings, alerts: {...settings.alerts, spike: e.target.checked}})} className="w-5 h-5 accent-orange-500" />
             </div>
             <div className="flex items-center justify-between p-3 bg-slate-800/20 border border-slate-800/50 rounded-lg">
                <span className="text-sm text-slate-300 font-medium">Critical Dominance Alerts</span>
                <input type="checkbox" checked={settings.alerts.high_usage} disabled={!settings.alerts.enabled} onChange={e => setSettings({...settings, alerts: {...settings.alerts, high_usage: e.target.checked}})} className="w-5 h-5 accent-orange-500" />
             </div>
           </div>

           <h3 className="text-sm font-black text-slate-300 uppercase tracking-widest flex items-center gap-2 pt-4 border-t border-slate-800/50 mt-6"><Clock size={16} className="text-emerald-400"/> Timing Intervals</h3>
           <div className="grid grid-cols-2 gap-4">
             <div>
               <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">Sync Interval (ms)</label>
               <input type="number" readOnly value={settings.intervals.refresh} className="w-full bg-[#020617] border border-slate-800 rounded-xl px-4 py-3 text-slate-400 opacity-50 cursor-not-allowed" />
             </div>
             <div>
               <label className="block text-[10px] font-bold text-slate-500 uppercase tracking-widest mb-2">ML Predict (ms)</label>
               <input type="number" readOnly value={settings.intervals.prediction} className="w-full bg-[#020617] border border-slate-800 rounded-xl px-4 py-3 text-slate-400 opacity-50 cursor-not-allowed" />
             </div>
           </div>
        </div>

        {/* Global Appliance Overrides */}
        <div className="lg:col-span-2 bg-slate-900/40 border border-white/5 rounded-[2rem] p-6 backdrop-blur-sm">
           <h3 className="text-sm font-black text-slate-300 uppercase tracking-widest flex items-center gap-2 mb-6"><Zap size={16} className="text-yellow-400"/> Core Appliance Baselines (kW)</h3>
           <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
             {Object.entries(settings.device_power).map(([key, val]) => (
                <div key={key} className="bg-[#020617] border border-slate-800 p-3 rounded-xl">
                   <label className="block text-[10px] uppercase font-bold text-slate-500 mb-1">{key}</label>
                   <input type="number" step="0.1" value={val} onChange={e => setSettings({...settings, device_power: {...settings.device_power, [key]: parseFloat(e.target.value)}})} className="w-full bg-transparent text-white font-bold outline-none" />
                </div>
             ))}
           </div>
        </div>

        {/* System & Mode Controls */}
        <div className="lg:col-span-2 bg-red-900/10 border border-red-500/20 rounded-[2rem] p-6 backdrop-blur-sm flex items-center justify-between">
            <div>
              <h3 className="text-lg font-bold text-red-400 mb-1">Danger Zone</h3>
              <p className="text-sm text-red-500/70 font-medium">These actions interact heavily with backend physical variables</p>
            </div>
            <div className="flex gap-4">
              <button 
                onClick={handleReset}
                className="px-6 py-3 bg-red-500/20 hover:bg-red-500 text-red-400 hover:text-white font-bold rounded-xl transition-all border border-red-500/50 flex flex-col items-center"
              >
                 <ShieldAlert size={18} className="mb-1" />
                 <span className="text-xs uppercase tracking-widest">Hard Reset Arrays</span>
              </button>
            </div>
        </div>

      </div>
    </section>
  );
}

export default App
