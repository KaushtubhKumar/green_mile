
import React, { useState } from 'react';
import { Header } from './components/Header';
import { SearchPanel } from './components/SearchPanel';
import { MapPlaceholder } from './components/MapPlaceholder';
import { RouteCard } from './components/RouteCard';
import { TrafficReportCard } from './components/TrafficReportCard';
import { RouteOption, TrafficReport, RoutePathData } from './types';

const App: React.FC = () => {
  const [hasSearched, setHasSearched] = useState(false);
  const [loading, setLoading] = useState(false);
  const [trafficReport, setTrafficReport] = useState<TrafficReport | null>(null);
  const [pathData, setPathData] = useState<RoutePathData | null>(null);
  const [routes, setRoutes] = useState<RouteOption[]>([]);
  const [selectedRouteId, setSelectedRouteId] = useState<string | null>(null);
  const [lastQuery, setLastQuery] = useState<{ origin: string; destination: string } | null>(null);
  const [modeTab, setModeTab] = useState<'balanced' | 'single'>('balanced');

  const getModeIcon = (mode: RouteOption['mode']) => {
    switch (mode) {
      case 'walk': return 'fa-walking';
      case 'bike': return 'fa-bicycle';
      case 'subway': return 'fa-train-subway';
      case 'ev': return 'fa-bolt';
      case 'car': return 'fa-car';
      case 'combo': return 'fa-route';
      default: return 'fa-route';
    }
  };

  const getModeLabel = (mode: RouteOption['mode']) => {
    switch (mode) {
      case 'walk': return 'Walk';
      case 'bike': return 'Bike';
      case 'subway': return 'Transit';
      case 'ev': return 'EV';
      case 'car': return 'Car';
      case 'combo': return 'Combo';
      default: return 'Route';
    }
  };

  const fetchRouteIntelligence = async (origin: string, destination: string) => {
    try {
      const response = await fetch("http://localhost:8008/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ origin, destination })
      });

      if (!response.ok) {
        throw new Error("Route service error");
      }

      const result = await response.json();
      setTrafficReport(result.traffic);
      setPathData(result.path);
      const nextRoutes = Array.isArray(result.modes) ? result.modes : [];
      setRoutes(nextRoutes);
      const best = nextRoutes.find((r: RouteOption) => r.isBest);
      setSelectedRouteId(best?.id || nextRoutes[0]?.id || null);
      setLastQuery({ origin, destination });
    } catch (error) {
      console.error("Route Intelligence Error:", error);
      // More robust fallback that stays "inland" relative to the map center
      setTrafficReport({
        level: 'Low',
        description: 'Light traffic detected on local residential streets.',
        ecoInsight: 'Perfect conditions for a low-emission walk or bike ride.',
        estimatedDelay: 0
      });
      setPathData({
        points: [
          {x: 350, y: 350}, 
          {x: 350, y: 500}, 
          {x: 450, y: 500}, 
          {x: 450, y: 600}
        ],
        center: { lat: 40.7306, lng: -73.9352 } // Center of Brooklyn/Queens away from water
      });
      setRoutes([]);
      setSelectedRouteId(null);
      setLastQuery(null);
    }
  };

  const fetchPathForMode = async (mode: RouteOption['mode']) => {
    if (!lastQuery) return;
    try {
      const response = await fetch("http://localhost:8008/route", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...lastQuery, mode })
      });
      if (!response.ok) return;
      const result = await response.json();
      if (result.path) setPathData(result.path);
      if (result.traffic) setTrafficReport(result.traffic);
    } catch {
      // keep previous path if per-mode fetch fails
    }
  };

  const handleSearch = async (origin: string, destination: string) => {
    if (!origin || !destination) return;
    
    setLoading(true);
    setHasSearched(false);
    
    await fetchRouteIntelligence(origin, destination);

    setLoading(false);
    setHasSearched(true);
  };

  const balancedRoutes = routes;
  const singleRoutes = routes.filter(r => !r.isCombo);
  const visibleRoutes = modeTab === 'balanced' ? balancedRoutes : singleRoutes;
  const selectedRoute =
    visibleRoutes.find(r => r.id === selectedRouteId) ||
    visibleRoutes[0] ||
    null;
  const resolveRouteMode = (route: RouteOption | null): RouteOption['mode'] => {
    if (!route) return 'car';
    if (route.mode === 'combo') {
      return route.primaryMode || 'subway';
    }
    return route.mode;
  };
  const hasRoutes = routes.length > 0;
  const hasVisibleRoutes = visibleRoutes.length > 0;
  const modeFallback: RouteOption['mode'][] = ['walk', 'bike', 'subway', 'ev', 'car'];

  return (
    <div className="min-h-screen pb-12 flex flex-col">
      <Header />
      
      <main className="flex-grow px-4 md:px-8 max-w-7xl mx-auto w-full grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mt-4">
        
        {/* Left Column: AI Intelligence */}
        <div className="lg:col-span-5 space-y-8 h-full flex flex-col">
          <SearchPanel onSearch={handleSearch} />

          {loading && (
            <div className="flex flex-col items-center justify-center py-24 space-y-8 bg-white/40 rounded-[3rem] border border-emerald-100 shadow-xl shadow-emerald-900/5">
              <div className="relative">
                <div className="w-20 h-20 border-4 border-emerald-100 border-t-emerald-600 rounded-full animate-spin"></div>
                <i className="fa-solid fa-compass-drafting absolute inset-0 flex items-center justify-center text-emerald-600 text-xl"></i>
              </div>
              <div className="text-center">
                <p className="text-xl font-black text-emerald-900 uppercase tracking-widest">Mapping Path</p>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-[0.4em] mt-2">Checking Street Grids</p>
              </div>
            </div>
          )}

          {!loading && hasSearched && trafficReport && (
            <div className="space-y-6 overflow-y-auto pr-2 pb-8 flex-grow">
              <TrafficReportCard report={trafficReport} />
              
              <div className="space-y-4">
                <div className="flex items-center justify-between px-2">
                  <h2 className="font-black text-slate-800 uppercase tracking-widest text-[11px]">Travel Modes</h2>
                  <div className="flex items-center gap-2 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-100">
                    <div className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider">Live Pathing</span>
                  </div>
                </div>

                <div className="flex items-center gap-2 px-2">
                  <button
                    type="button"
                    onClick={() => {
                      setModeTab('balanced');
                      setSelectedRouteId(balancedRoutes[0]?.id || null);
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all ${
                      modeTab === 'balanced'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white/70 text-slate-600 border-white/80 hover:bg-emerald-50'
                    }`}
                  >
                    Balanced
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setModeTab('single');
                      setSelectedRouteId(singleRoutes[0]?.id || null);
                    }}
                    className={`px-4 py-2 rounded-full text-xs font-bold uppercase tracking-wider border transition-all ${
                      modeTab === 'single'
                        ? 'bg-emerald-600 text-white border-emerald-600'
                        : 'bg-white/70 text-slate-600 border-white/80 hover:bg-emerald-50'
                    }`}
                  >
                    Single
                  </button>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {visibleRoutes.map((route) => (
                    <RouteCard
                      key={route.id}
                      route={route}
                      selected={route.id === selectedRoute?.id}
                      onSelect={(r) => {
                        setSelectedRouteId(r.id);
                        fetchPathForMode(resolveRouteMode(r));
                      }}
                    />
                  ))}
                  {!hasRoutes && (
                    <div className="col-span-full bg-white/70 border border-amber-200/70 rounded-3xl p-6 text-center">
                      <p className="text-sm font-semibold text-amber-700">No route modes available.</p>
                      <p className="text-xs text-slate-500 mt-1">Start the route server to enable live mode suggestions.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {!loading && !hasSearched && (
            <div className="flex-grow flex flex-col items-center justify-center text-center p-12 space-y-8 border-2 border-dashed border-emerald-100/40 rounded-[3.5rem] bg-emerald-50/10">
              <div className="relative group">
                <div className="absolute inset-0 bg-emerald-200/20 rounded-full blur-[60px] animate-pulse"></div>
                <div className="relative w-24 h-24 rounded-full bg-white flex items-center justify-center shadow-2xl border border-emerald-50 transition-all group-hover:rotate-12">
                  <i className="fa-solid fa-map-location-dot text-emerald-400 text-4xl"></i>
                </div>
              </div>
              <div>
                <h3 className="text-2xl font-black text-emerald-900 mb-4 tracking-tight">Eco-Journey Ready</h3>
                <p className="text-sm text-slate-400 max-w-[280px] mx-auto leading-relaxed font-medium">
                  Enter your route to generate a street-aligned green path with real-time carbon analysis.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* Right Column: Map Dashboard */}
        <div className="lg:col-span-7 h-full lg:sticky lg:top-8 space-y-4">
          <div className="flex flex-wrap gap-2 bg-white/70 border border-white/80 rounded-2xl p-3 shadow-xl shadow-emerald-900/5">
            {hasVisibleRoutes ? (
              visibleRoutes.map((route) => {
                const active = route.id === selectedRoute?.id;
                return (
                  <button
                    key={route.id}
                    type="button"
                    onClick={() => {
                      setSelectedRouteId(route.id);
                      fetchPathForMode(resolveRouteMode(route));
                    }}
                    className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all ${
                      active
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'bg-white/70 text-slate-600 hover:bg-emerald-50 border border-emerald-100'
                    }`}
                  >
                    <i className={`fa-solid ${getModeIcon(route.mode)}`}></i>
                    {getModeLabel(route.mode)}
                  </button>
                );
              })
            ) : (
              modeFallback.map((mode) => (
                <button
                  key={mode}
                  type="button"
                  disabled
                  className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider bg-white/60 text-slate-400 border border-white/70 cursor-not-allowed"
                >
                  <i className={`fa-solid ${getModeIcon(mode)}`}></i>
                  {getModeLabel(mode)}
                </button>
              ))
            )}
          </div>
          <MapPlaceholder 
            trafficLevel={trafficReport?.level} 
            pathData={pathData} 
            isVisible={hasSearched}
            selectedRoute={selectedRoute}
          />
        </div>

      </main>

      <footer className="mt-20 pb-12 opacity-50">
        <div className="max-w-7xl mx-auto px-8 flex flex-col items-center gap-4">
          <div className="h-px w-16 bg-emerald-200"></div>
          <p className="text-[10px] font-black uppercase tracking-[0.5em] text-emerald-900">Green Miles • v1.0 NYC</p>
        </div>
      </footer>
    </div>
  );
};

export default App;
