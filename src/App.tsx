import React, { useState, useEffect, useRef } from 'react';
import { 
  Activity, 
  Camera, 
  Shield, 
  Settings, 
  Database, 
  AlertCircle, 
  CheckCircle2, 
  Wifi, 
  Cpu,
  Terminal,
  Search,
  Maximize2
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

// Helper for tailwind classes
function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

import { AuditLog, CameraStatus, TriggerEvent } from './types';

export default function App() {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'cameras' | 'analytics' | 'config'>('dashboard');
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [cameras, setCameras] = useState<CameraStatus[]>(
    Array.from({ length: 20 }, (_, i) => ({
      id: `CAM-${(i + 1).toString().padStart(2, '0')}`,
      status: Math.random() > 0.1 ? 'online' : 'offline',
      lastResult: Math.random() > 0.5 ? 'OK' : 'NOK'
    }))
  );
  const [prompt, setPrompt] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [lastTrigger, setLastTrigger] = useState<TriggerEvent | null>(null);
  
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    // Connect to WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const socket = new WebSocket(`${protocol}//${window.location.host}`);
    socketRef.current = socket;

    socket.onmessage = (event) => {
      const data = JSON.parse(event.data);
      if (data.type === 'TRIGGER_EVENT') {
        setLastTrigger(data.payload);
        // Simulate camera activity
        setCameras(prev => prev.map(c => ({ ...c, status: 'inspecting' })));
        setTimeout(() => {
          setCameras(prev => prev.map(c => ({ ...c, status: 'online' })));
          fetchLogs();
        }, 2000);
      }
    };

    fetchLogs();
    const interval = setInterval(fetchLogs, 5000);

    return () => {
      socket.close();
      clearInterval(interval);
    };
  }, []);

  const fetchLogs = async () => {
    try {
      const res = await fetch('/api/audit');
      const data = await res.json();
      setLogs(data);
    } catch (err) {
      console.error('Failed to fetch logs:', err);
    }
  };

  const handleCognitiveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim()) return;
    
    setIsProcessing(true);
    try {
      const res = await fetch('/api/cognitive/parse', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const data = await res.json();
      console.log('Intent Parsed:', data.intent);
      
      // Simulate system response
      setTimeout(() => {
        setIsProcessing(false);
        setPrompt('');
      }, 1000);
    } catch (err) {
      console.error('Cognitive error:', err);
      setIsProcessing(false);
    }
  };

  const simulateTrigger = async () => {
    try {
      await fetch('/api/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          source: 'ESP-NOW_NODE_01', 
          type: 'PROXIMITY_TRIGGER', 
          vin: `VIN-${Math.random().toString(36).substring(2, 10).toUpperCase()}` 
        })
      });
    } catch (err) {
      console.error('Trigger error:', err);
    }
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans selection:bg-[#141414] selection:text-[#E4E3E0]">
      {/* Top Header */}
      <header className="border-b border-[#141414] px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="bg-[#141414] text-[#E4E3E0] p-2 rounded-sm">
            <Shield size={24} />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tighter uppercase">V-OS Cognitive Elastic</h1>
            <p className="text-[10px] font-mono opacity-50 uppercase tracking-widest">Industrial Edge Inspection System v4.2</p>
          </div>
        </div>
        
        <div className="flex items-center gap-8">
          <div className="flex items-center gap-2">
            <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
            <span className="text-[10px] font-mono uppercase tracking-wider">System Online (Edge)</span>
          </div>
          <div className="flex items-center gap-2">
            <Wifi size={14} />
            <span className="text-[10px] font-mono uppercase tracking-wider">ESP-NOW Swarm: 20/20 Active</span>
          </div>
          <button 
            onClick={simulateTrigger}
            className="bg-[#141414] text-[#E4E3E0] px-4 py-2 text-[10px] font-mono uppercase tracking-widest hover:bg-opacity-90 transition-all active:scale-95"
          >
            Manual Trigger
          </button>
        </div>
      </header>

      <div className="flex h-[calc(100vh-73px)]">
        {/* Sidebar Navigation */}
        <nav className="w-20 border-r border-[#141414] flex flex-col items-center py-8 gap-8">
          <NavButton active={activeTab === 'dashboard'} onClick={() => setActiveTab('dashboard')} icon={<Activity size={20} />} label="Dash" />
          <NavButton active={activeTab === 'cameras'} onClick={() => setActiveTab('cameras')} icon={<Camera size={20} />} label="Swarm" />
          <NavButton active={activeTab === 'analytics'} onClick={() => setActiveTab('analytics')} icon={<Database size={20} />} label="Logs" />
          <NavButton active={activeTab === 'config'} onClick={() => setActiveTab('config')} icon={<Settings size={20} />} label="Cfg" />
        </nav>

        {/* Main Content Area */}
        <main className="flex-1 overflow-hidden flex flex-col">
          {/* Cognitive Bar */}
          <div className="border-b border-[#141414] p-4 bg-white/50 backdrop-blur-sm">
            <form onSubmit={handleCognitiveSubmit} className="relative max-w-4xl mx-auto">
              <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#141414]/40">
                <Terminal size={18} />
              </div>
              <input 
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="PROMPT COGNITIVE ENGINE (e.g., 'Detect scratches on door panels, ignore blue reflections')"
                className="w-full bg-transparent border border-[#141414] py-3 pl-12 pr-4 text-xs font-mono uppercase tracking-wider focus:outline-none focus:ring-1 focus:ring-[#141414] placeholder:text-[#141414]/20"
              />
              {isProcessing && (
                <div className="absolute right-4 top-1/2 -translate-y-1/2">
                  <div className="w-4 h-4 border-2 border-[#141414] border-t-transparent rounded-full animate-spin" />
                </div>
              )}
            </form>
          </div>

          <div className="flex-1 overflow-y-auto p-6">
            <AnimatePresence mode="wait">
              {activeTab === 'dashboard' && (
                <motion.div 
                  key="dashboard"
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  className="grid grid-cols-12 gap-6"
                >
                  {/* Status Cards */}
                  <div className="col-span-12 grid grid-cols-4 gap-6">
                    <StatusCard title="Inspection Rate" value="142" unit="u/hr" trend="+12%" />
                    <StatusCard title="Yield (OK)" value="98.4" unit="%" trend="+0.2%" />
                    <StatusCard title="Avg Latency" value="42" unit="ms" trend="-2ms" />
                    <StatusCard title="Anomalies" value="12" unit="today" trend="Stable" />
                  </div>

                  {/* Camera Swarm Preview */}
                  <div className="col-span-8 border border-[#141414] bg-white p-6">
                    <div className="flex items-center justify-between mb-6">
                      <h2 className="font-serif italic text-lg">V-ID Swarm Monitor</h2>
                      <div className="flex gap-2">
                        <span className="text-[10px] font-mono bg-emerald-100 text-emerald-800 px-2 py-1 rounded-sm uppercase">20 Nodes Active</span>
                      </div>
                    </div>
                    <div className="grid grid-cols-5 gap-4">
                      {cameras.map((cam) => (
                        <div 
                          key={cam.id}
                          className={cn(
                            "aspect-video border border-[#141414] p-2 flex flex-col justify-between transition-all duration-300",
                            cam.status === 'inspecting' ? "bg-[#141414] text-[#E4E3E0]" : "bg-[#F5F5F3]",
                            cam.status === 'offline' && "opacity-30 grayscale"
                          )}
                        >
                          <div className="flex items-center justify-between">
                            <span className="text-[8px] font-mono uppercase">{cam.id}</span>
                            {cam.status === 'inspecting' ? (
                              <Cpu size={10} className="animate-spin" />
                            ) : cam.lastResult === 'OK' ? (
                              <CheckCircle2 size={10} className="text-emerald-500" />
                            ) : (
                              <AlertCircle size={10} className="text-rose-500" />
                            )}
                          </div>
                          <div className="h-full flex items-center justify-center">
                            <Camera size={24} className="opacity-10" />
                          </div>
                          <div className="flex items-center justify-between mt-1">
                            <span className="text-[7px] font-mono opacity-50 uppercase">{cam.status}</span>
                            <span className="text-[7px] font-mono uppercase">{cam.lastResult}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Live Trigger Feed */}
                  <div className="col-span-4 border border-[#141414] bg-[#141414] text-[#E4E3E0] p-6 flex flex-col">
                    <h2 className="font-serif italic text-lg mb-4">Wireless Event Stream</h2>
                    <div className="flex-1 font-mono text-[10px] space-y-4 overflow-y-auto pr-2 custom-scrollbar">
                      {lastTrigger && (
                        <div className="border-l-2 border-emerald-500 pl-3 py-1 bg-emerald-500/10">
                          <p className="text-emerald-400">NEW_TRIGGER_DETECTED</p>
                          <p>SOURCE: {lastTrigger.source}</p>
                          <p>TYPE: {lastTrigger.type}</p>
                          <p>VIN: {lastTrigger.vin}</p>
                          <p className="opacity-50">{new Date(lastTrigger.timestamp).toLocaleTimeString()}</p>
                        </div>
                      )}
                      {logs.slice(0, 5).map((log) => (
                        <div key={log.id} className="border-l border-white/20 pl-3 py-1">
                          <p className="opacity-50">[{new Date(log.timestamp).toLocaleTimeString()}]</p>
                          <p>{log.event_type}</p>
                          <p>CAM: {log.camera_id} | VIN: {log.vin}</p>
                          <p className={cn(log.result === 'OK' ? 'text-emerald-400' : 'text-rose-400')}>RESULT: {log.result}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}

              {activeTab === 'cameras' && (
                <motion.div 
                  key="cameras"
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0, x: -20 }}
                  className="h-full flex flex-col"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-serif italic text-2xl">Camera Swarm Management</h2>
                    <div className="flex gap-4">
                      <button className="border border-[#141414] px-4 py-2 text-[10px] font-mono uppercase tracking-widest hover:bg-[#141414] hover:text-[#E4E3E0] transition-all">Sync All Nodes</button>
                      <button className="border border-[#141414] px-4 py-2 text-[10px] font-mono uppercase tracking-widest hover:bg-[#141414] hover:text-[#E4E3E0] transition-all">Calibrate Swarm</button>
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-4 gap-6 flex-1 overflow-y-auto pr-4">
                    {cameras.map((cam) => (
                      <div key={cam.id} className="border border-[#141414] bg-white p-4 flex flex-col gap-4 group hover:shadow-lg transition-all">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Camera size={16} />
                            <span className="font-bold font-mono">{cam.id}</span>
                          </div>
                          <div className={cn(
                            "w-2 h-2 rounded-full",
                            cam.status === 'online' ? "bg-emerald-500" : "bg-rose-500"
                          )} />
                        </div>
                        <div className="aspect-video bg-[#F5F5F3] border border-[#141414]/10 flex items-center justify-center relative overflow-hidden">
                           <img 
                            src={`https://picsum.photos/seed/${cam.id}/400/225`} 
                            alt={cam.id} 
                            className="w-full h-full object-cover opacity-80 group-hover:scale-105 transition-transform duration-500"
                            referrerPolicy="no-referrer"
                           />
                           <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-2">
                              <button className="text-[8px] font-mono text-white uppercase tracking-widest flex items-center gap-1">
                                <Maximize2 size={10} /> Open Stream
                              </button>
                           </div>
                        </div>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="border border-[#141414]/10 p-2">
                            <p className="text-[8px] font-mono opacity-50 uppercase">Exposure</p>
                            <p className="text-[10px] font-mono">42ms</p>
                          </div>
                          <div className="border border-[#141414]/10 p-2">
                            <p className="text-[8px] font-mono opacity-50 uppercase">Temp</p>
                            <p className="text-[10px] font-mono">38.4°C</p>
                          </div>
                        </div>
                        <button className="w-full border border-[#141414] py-2 text-[8px] font-mono uppercase tracking-widest hover:bg-[#141414] hover:text-[#E4E3E0] transition-all">ROI Editor</button>
                      </div>
                    ))}
                  </div>
                </motion.div>
              )}

              {activeTab === 'analytics' && (
                <motion.div 
                  key="analytics"
                  initial={{ opacity: 0, scale: 0.98 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 1.02 }}
                  className="h-full flex flex-col"
                >
                  <div className="flex items-center justify-between mb-6">
                    <h2 className="font-serif italic text-2xl">Audit & Analytics</h2>
                    <div className="flex gap-2">
                      <div className="relative">
                        <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 opacity-30" />
                        <input type="text" placeholder="Filter by VIN or CAM..." className="bg-transparent border border-[#141414] py-2 pl-8 pr-4 text-[10px] font-mono uppercase focus:outline-none" />
                      </div>
                      <button className="bg-[#141414] text-[#E4E3E0] px-4 py-2 text-[10px] font-mono uppercase tracking-widest">Export CSV</button>
                    </div>
                  </div>

                  <div className="flex-1 border border-[#141414] bg-white overflow-hidden flex flex-col">
                    <div className="grid grid-cols-12 border-b border-[#141414] bg-[#F5F5F3] p-4 text-[10px] font-mono uppercase tracking-widest opacity-50">
                      <div className="col-span-2">Timestamp</div>
                      <div className="col-span-2">Event</div>
                      <div className="col-span-2">Camera</div>
                      <div className="col-span-2">VIN</div>
                      <div className="col-span-1">Result</div>
                      <div className="col-span-3">Details</div>
                    </div>
                    <div className="flex-1 overflow-y-auto">
                      {logs.map((log) => (
                        <div key={log.id} className="grid grid-cols-12 border-b border-[#141414]/10 p-4 text-[11px] font-mono hover:bg-[#F5F5F3] transition-colors">
                          <div className="col-span-2 opacity-50">{new Date(log.timestamp).toLocaleString()}</div>
                          <div className="col-span-2 font-bold">{log.event_type}</div>
                          <div className="col-span-2">{log.camera_id}</div>
                          <div className="col-span-2">{log.vin}</div>
                          <div className="col-span-1">
                            <span className={cn(
                              "px-2 py-0.5 rounded-sm",
                              log.result === 'OK' ? "bg-emerald-100 text-emerald-800" : "bg-rose-100 text-rose-800"
                            )}>
                              {log.result}
                            </span>
                          </div>
                          <div className="col-span-3 opacity-70 truncate">{log.details}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>

      {/* Bottom Status Bar */}
      <footer className="border-t border-[#141414] px-6 py-2 flex items-center justify-between text-[10px] font-mono uppercase tracking-widest bg-white/80 backdrop-blur-sm">
        <div className="flex gap-6">
          <span className="opacity-50">CPU: 12%</span>
          <span className="opacity-50">MEM: 142MB / 512MB</span>
          <span className="opacity-50">DISK: 1.2GB FREE</span>
        </div>
        <div className="flex gap-6">
          <span className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            GATEWAY_S3_READY
          </span>
          <span className="flex items-center gap-2">
            <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            SQLITE_SYNC_OK
          </span>
        </div>
      </footer>
    </div>
  );
}

function NavButton({ active, onClick, icon, label }: { active: boolean; onClick: () => void; icon: React.ReactNode; label: string }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "flex flex-col items-center gap-1 transition-all duration-300 group",
        active ? "text-[#141414]" : "text-[#141414]/30 hover:text-[#141414]"
      )}
    >
      <div className={cn(
        "p-3 rounded-sm transition-all",
        active ? "bg-[#141414] text-[#E4E3E0]" : "bg-transparent group-hover:bg-[#141414]/5"
      )}>
        {icon}
      </div>
      <span className="text-[8px] font-mono uppercase font-bold tracking-tighter">{label}</span>
    </button>
  );
}

function StatusCard({ title, value, unit, trend }: { title: string; value: string; unit: string; trend: string }) {
  const isPositive = trend.startsWith('+');
  const isNeutral = trend === 'Stable';
  
  return (
    <div className="border border-[#141414] bg-white p-4 flex flex-col gap-1">
      <span className="text-[10px] font-mono uppercase opacity-50 tracking-widest">{title}</span>
      <div className="flex items-baseline gap-1">
        <span className="text-3xl font-bold tracking-tighter">{value}</span>
        <span className="text-xs font-mono opacity-50">{unit}</span>
      </div>
      <div className={cn(
        "text-[10px] font-mono uppercase",
        isNeutral ? "text-[#141414]/50" : isPositive ? "text-emerald-600" : "text-rose-600"
      )}>
        {trend}
      </div>
    </div>
  );
}
