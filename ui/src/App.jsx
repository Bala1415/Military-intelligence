import React, { useState, useEffect } from 'react';
import OverviewCards from './components/OverviewCards';
import MapComponent from './components/Map';
import GraphComponent from './components/Graph';
import Alerts from './components/Alerts';
import Heatmap from './components/Heatmap';
import VideoPanel from './components/VideoPanel';
import VoiceControl from './components/VoiceControl';
import ReplayController from './components/ReplayController';
import ActivityTimeline from './components/ActivityTimeline';
import ExplainabilityPanel from './components/ExplainabilityPanel';
import EvidencePanel from './components/EvidencePanel';
import RecommendationPanel from './components/RecommendationPanel';
import AnalystNotes from './components/AnalystNotes';
import { Shield, Menu, Bell, BarChart2, Eye } from 'lucide-react';

const App = () => {
    const [activeTab, setActiveTab] = useState('dashboard');
    const [socket, setSocket] = useState(null);

    // Data State
    const [history, setHistory] = useState([]);
    const [currentStep, setCurrentStep] = useState(0);
    const [isPlaying, setIsPlaying] = useState(true);
    const [units, setUnits] = useState({});
    const [alerts, setAlerts] = useState([]);
    const [timelineEvents, setTimelineEvents] = useState([]);
    const [graphData, setGraphData] = useState([]);
    const [heatmapData, setHeatmapData] = useState([]);
    const [soldierMsg, setSoldierMsg] = useState(null);

    // Analyst State
    const [selectedAlert, setSelectedAlert] = useState(null);
    const [evidence, setEvidence] = useState(null);

    // View State
    const [mapView, setMapView] = useState({ center: null, zoom: null });
    const [highlightedNodes, setHighlightedNodes] = useState([]);
    const [isVideoFullScreen, setIsVideoFullScreen] = useState(false);

    useEffect(() => {
        if (activeTab === 'alerts') {
             // Logic when tab changes if needed
        }
    }, [activeTab]);

    useEffect(() => {
        const newSocket = new WebSocket('ws://localhost:8000/ws');

        newSocket.onopen = () => {
            console.log('✅ Connected to WebSocket');
        };
        
        newSocket.onerror = (error) => {
            console.error('❌ WebSocket Error:', error);
        };
        
        newSocket.onclose = () => {
            console.warn('⚠️ WebSocket Closed');
        };

        newSocket.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                
                // Debug logging
                if (data.type === 'STATE_UPDATE') {
                    console.log('📡 Received STATE_UPDATE:', {
                        units: Object.keys(data.units || {}).length,
                        alerts: data.alerts?.length || 0,
                        graph: data.graph?.length || 0,
                        mode: data.mode,
                        isPlaying: isPlaying
                    });
                    
                    if (data.alerts && data.alerts.length > 0) {
                        console.log('🚨 ALERTS RECEIVED:', data.alerts);
                    }
                    
                    if (data.graph && data.graph.length > 0) {
                        console.log('📊 GRAPH DATA:', data.graph);
                    }
                    
                    // Always add to history
                    setHistory(prev => {
                        const newHistory = [...prev, data];
                        if (newHistory.length > 600) newHistory.shift();
                        return newHistory;
                    });

                    // Auto-enable playing mode for video analysis
                    if (data.mode === 'video') {
                        console.log('🎬 Video mode detected, enabling auto-play');
                        setIsPlaying(true);
                    }

                    // ALWAYS update state for video mode, regardless of isPlaying
                    const shouldUpdate = isPlaying || data.mode === 'video';
                    console.log('🔄 Should update UI:', shouldUpdate);
                    
                    if (shouldUpdate) {
                        setCurrentStep(prev => prev + 1);
                        
                        // Update units
                        if (data.units && Object.keys(data.units).length > 0) {
                            setUnits(data.units);
                            console.log('✅ Updated units:', Object.keys(data.units).length, 'units');
                        }
                        
                        // Update graph
                        if (data.graph && data.graph.length > 0) {
                            setGraphData(data.graph);
                            console.log('✅ Updated graph:', data.graph.length, 'edges');
                        } else {
                            console.warn('⚠️ No graph data in update');
                        }
                        
                        // Accumulate alerts instead of replacing (keep last 50)
                        if (data.alerts && data.alerts.length > 0) {
                            setAlerts(prev => {
                                const newAlerts = [...prev, ...data.alerts];
                                // Keep only last 50 alerts
                                if (newAlerts.length > 50) {
                                    return newAlerts.slice(-50);
                                }
                                return newAlerts;
                            });
                            console.log('🎯 Added alerts, total:', data.alerts.length);
                        }
                        
                        setTimelineEvents(data.timeline || []);
                        setHeatmapData(data.heatmap);
                    }
                } else if (data.type === 'VOICE_ALERT') {
                    speak(data.message);
                } else if (data.type === 'SOLDIER_ACK') {
                    setSoldierMsg(data.message);
                    setTimeout(() => setSoldierMsg(null), 5000);
                } else if (data.type === 'ANALYST_EVIDENCE') {
                    setEvidence(data.evidence);
                }
                
                // Auto-select CRITICAL alerts for Popup
                if (data.alerts && data.alerts.length > 0) {
                     const criticalAlert = data.alerts.find(a => a.severity === 'CRITICAL');
                     if (criticalAlert) {
                         setSelectedAlert(criticalAlert);
                         // Also trigger voice
                         speak(`Emergency Alert. ${criticalAlert.title} detected in ${criticalAlert.zone}.`);
                     }
                }
            } catch (e) {
                console.error("Error parsing WS message", e);
            }
        };

        setSocket(newSocket);
        return () => newSocket.close();
    }, [isPlaying]);

    // Handle Replay Sync
    useEffect(() => {
        if (!isPlaying && history.length > 0) {
            const state = history[Math.min(currentStep, history.length - 1)];
            if (state) {
                setUnits(state.units);
                setGraphData(state.graph);
                setAlerts(state.alerts);
                setTimelineEvents(state.timeline || []);
                setHeatmapData(state.heatmap);
            }
        }
    }, [currentStep, isPlaying, history]);

    const speak = (text) => {
        const utterance = new SpeechSynthesisUtterance(text);
        window.speechSynthesis.speak(utterance);
    };

    const handleVoiceCommand = (command) => {
        if (socket && socket.readyState === WebSocket.OPEN) {
            socket.send(command);
        }
    };

    const handleAlertClick = (alert) => {
        setSelectedAlert(alert);
        setEvidence(null);
        if (socket) {
            socket.send(JSON.stringify({ type: 'ANALYST_REQUEST_EVIDENCE', alert_id: alert.id }));
        }
        // Zoom map to alert zone
        if (alert.zone === 'Zone_B') {
            setMapView({ center: [34.0522, -118.2437], zoom: 18 });
        }
        setHighlightedNodes(alert.entities || []);
    };

    const handleSaveNote = (alertId, note) => {
        if (socket) {
            socket.send(JSON.stringify({ type: 'ANALYST_ADD_NOTE', alert_id: alertId, note }));
        }
    };

    const handleDismissAlert = (alert) => {
        // Remove the dismissed alert from the list
        setAlerts(prev => prev.filter(a => a.id !== alert.id));
        setHighlightedNodes([]);
    };

    return (
        <div className="flex h-screen bg-military-900 text-white overflow-hidden font-sans relative">
            {/* Emergency Popup Overlay */}
            {selectedAlert && selectedAlert.severity === 'CRITICAL' && (
                 <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-sm animate-in fade-in duration-300">
                    <div className="bg-military-900 border-4 border-red-600 rounded-xl p-8 max-w-2xl w-full shadow-2xl relative overflow-hidden animate-bounce-slight">
                        {/* Pulsing Background */}
                        <div className="absolute inset-0 bg-red-500/10 animate-pulse pointer-events-none"></div>
                        
                        <div className="relative z-10 flex flex-col items-center text-center">
                            <div className="bg-red-600 text-white p-4 rounded-full mb-6 animate-pulse">
                                <Shield size={48} />
                            </div>
                            
                            <h2 className="text-4xl font-black text-red-500 mb-2 tracking-tighter uppercase">EMERGENCY ALERT</h2>
                            <h3 className="text-2xl font-bold text-white mb-6 border-b border-red-500/30 pb-4 w-full text-center">
                                {selectedAlert.title}
                            </h3>
                            
                            <div className="grid grid-cols-2 gap-4 w-full mb-8 text-left bg-military-800/50 p-4 rounded-lg border border-red-500/20">
                                <div>
                                    <span className="text-military-400 text-sm uppercase block">Zone</span>
                                    <span className="text-xl font-mono text-white">{selectedAlert.zone}</span>
                                </div>
                                <div>
                                    <span className="text-military-400 text-sm uppercase block">Threat Confidence</span>
                                    <span className="text-xl font-mono text-red-400 font-bold">{selectedAlert.details?.Confidence || "HIGH"}</span>
                                </div>
                                <div>
                                    <span className="text-military-400 text-sm uppercase block">Entity</span>
                                    <span className="text-xl font-mono text-white">{selectedAlert.entities?.join(', ')}</span>
                                </div>
                                <div>
                                    <span className="text-military-400 text-sm uppercase block">Action</span>
                                    <span className="text-xl font-mono text-white uppercase animate-pulse">Immediate Interception Required</span>
                                </div>
                                <div>
                                    <span className="text-military-400 text-sm uppercase block">Anomaly Matrix</span>
                                    <span className="text-sm font-mono text-accent-400">{selectedAlert.details?.Pattern || "N/A"}</span>
                                </div>
                            </div>
                            
                            <div className="flex space-x-4 w-full">
                                <button 
                                    onClick={() => setSelectedAlert(null)}
                                    className="flex-1 bg-transparant border border-red-600 text-red-500 py-4 rounded-lg font-bold hover:bg-red-600/10 transition-colors uppercase tracking-widest"
                                >
                                    Dismiss
                                </button>
                                <button 
                                    onClick={() => {
                                        setSelectedAlert(null);
                                        // Optional: Send authorization to backend
                                        if (socket && selectedAlert) {
                                            socket.send(JSON.stringify({ 
                                                type: 'ANALYST_AUTHORIZE_RESPONSE', 
                                                alert_id: selectedAlert.id 
                                            }));
                                        }
                                    }}
                                    className="flex-1 bg-red-600 text-white py-4 rounded-lg font-bold hover:bg-red-700 transition-colors uppercase tracking-widest shadow-[0_0_20px_rgba(220,38,38,0.5)]"
                                >
                                    Authorize Response
                                </button>
                            </div>
                        </div>
                    </div>
                 </div>
            )}

            {/* Full Screen Video Overlay */}
            {isVideoFullScreen && (
                <VideoPanel 
                    isFullScreen={true} 
                    onToggleFullScreen={() => setIsVideoFullScreen(false)} 
                />
            )}

            <aside className="w-16 bg-military-800 flex flex-col items-center py-4 border-r border-military-700 z-20">
                <div className="mb-8 p-2 bg-military-700 rounded-lg">
                    <Shield size={24} className="text-accent-500" />
                </div>
                <nav className="flex-1 space-y-4 w-full flex flex-col items-center">
                    <button onClick={() => setActiveTab('dashboard')} className={`p-3 rounded-lg transition-colors ${activeTab === 'dashboard' ? 'bg-military-700 text-white' : 'text-military-400 hover:text-white'}`}><Menu size={20} /></button>
                    <button onClick={() => setActiveTab('analyst')} className={`p-3 rounded-lg transition-colors ${activeTab === 'analyst' ? 'bg-military-700 text-white' : 'text-military-400 hover:text-white'}`}><Eye size={20} /></button>
                    <button onClick={() => setActiveTab('alerts')} className={`p-3 rounded-lg transition-colors ${activeTab === 'alerts' ? 'bg-military-700 text-white' : 'text-military-400 hover:text-white'}`}><Bell size={20} /></button>
                </nav>
            </aside>

            <main className="flex-1 flex flex-col overflow-hidden relative">
                <header className="h-16 bg-military-800 border-b border-military-700 flex items-center justify-between px-6 z-10 shadow-md">
                    <div>
                        <h1 className="text-xl font-bold tracking-tight text-white uppercase">Military Intelligence Command</h1>
                        <p className="text-xs text-military-400 uppercase tracking-widest">Advanced Analyst Workstation</p>
                    </div>
                    <div className="flex items-center space-x-4">
                        <div className="flex items-center space-x-2 bg-military-900 px-3 py-1 rounded border border-military-700">
                            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                            <span className="text-[10px] font-mono text-green-400">SECURE LINK ACTIVE</span>
                        </div>
                    </div>
                </header>

                <div className="flex-1 p-4 overflow-y-auto bg-military-900 custom-scrollbar relative">
                    {soldierMsg && (
                        <div className="absolute top-4 left-1/2 transform -translate-x-1/2 bg-blue-600 text-white px-6 py-3 rounded-lg shadow-xl z-50 animate-bounce flex items-center">
                            <span className="mr-2">🪖</span> {soldierMsg}
                        </div>
                    )}

                    <OverviewCards 
                        units={units} 
                        alerts={alerts} 
                        onCardClick={(id) => {
                            console.log("Card Clicked:", id);
                            if (id === 'units') {
                                // Focus on map/units
                                setMapView({ center: [13.01544, 79.99759], zoom: 16 });
                            } else if (id === 'alerts') {
                                // Switch tab or scroll to alerts (currently alerts are on right)
                                // Maybe highlight alerts container?
                                setActiveTab('alerts');
                            } else if (id === 'zones') {
                                // Focus on restricted zone on map
                                setMapView({ center: [13.01544, 79.99759], zoom: 18 });
                            } else if (id === 'video') {
                                setIsVideoFullScreen(true);
                            }
                        }}
                    />

                    <div className="grid grid-cols-12 gap-4 h-[calc(100vh-280px)] min-h-[600px] max-h-[calc(100vh-280px)]">
                        {/* Left Column: Map & Heatmap */}
                        <div className="col-span-12 lg:col-span-2 flex flex-col gap-4 h-full overflow-hidden">
                            <div className="flex-1 bg-military-800 rounded-lg border border-military-700 overflow-hidden relative min-h-0">
                                <div className="absolute top-2 left-2 z-[400] bg-black/50 px-2 py-1 rounded text-[10px] font-bold">GEOSPATIAL INTEL</div>
                                <MapComponent units={units} viewState={mapView} />
                            </div>
                            <div className="h-1/3 bg-military-800 rounded-lg border border-military-700 overflow-hidden relative flex-shrink-0">
                                <div className="absolute top-2 left-2 z-10 bg-black/50 px-2 py-1 rounded text-[10px] font-bold">RISK MATRIX</div>
                                <Heatmap data={heatmapData} />
                            </div>
                        </div>

                        {/* Middle Column: Graph & Video */}
                        <div className="col-span-12 lg:col-span-8 flex flex-col gap-4 h-full overflow-hidden">
                            <div className="h-1/2 bg-military-800 rounded-lg border border-military-700 overflow-hidden relative min-h-0">
                                <div className="absolute top-2 left-2 z-10 bg-black/50 px-2 py-1 rounded text-[10px] font-bold">TEMPORAL GRAPH</div>
                                <GraphComponent data={graphData} highlightedNodes={highlightedNodes} />
                            </div>
                            <div className="flex-1 bg-military-800 rounded-lg border border-military-700 overflow-hidden relative min-h-0">
                                <div className="absolute top-2 left-2 z-10 bg-black/50 px-2 py-1 rounded text-[10px] font-bold">LIVE SURVEILLANCE</div>
                                {!isVideoFullScreen ? (
                                    <VideoPanel 
                                        isFullScreen={false} 
                                        onToggleFullScreen={() => setIsVideoFullScreen(true)} 
                                    />
                                ) : (
                                    <div className="w-full h-full flex items-center justify-center bg-military-900/50">
                                        <div className="text-military-500 text-sm animate-pulse">Displaying in Full Screen Mode</div>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* Right Column: Alerts & Timeline */}
                        <div className="col-span-12 lg:col-span-2 flex flex-col gap-4 h-full overflow-hidden">
                            <div className="h-1/2 min-h-0 overflow-hidden">
                                <Alerts
                                    alerts={alerts}
                                    onInvestigate={(a) => handleAlertClick(a)}
                                    onDismiss={(a) => handleDismissAlert(a)}
                                />
                            </div>
                            <div className="h-1/2 min-h-0 overflow-hidden">
                                <ActivityTimeline events={timelineEvents} />
                            </div>
                        </div>
                    </div>

                    {/* Analyst Intelligence Section (Appears when an alert is selected) */}
                    {selectedAlert && selectedAlert.severity !== 'CRITICAL' && (
                        <div className="mt-4 grid grid-cols-12 gap-4 animate-slide-up">
                            <div className="col-span-12 lg:col-span-3 h-64">
                                <ExplainabilityPanel alert={selectedAlert} />
                            </div>
                            <div className="col-span-12 lg:col-span-3 h-64">
                                <EvidencePanel evidence={evidence} />
                            </div>
                            <div className="col-span-12 lg:col-span-3 h-64">
                                <RecommendationPanel recommendations={selectedAlert.recommendations} />
                            </div>
                            <div className="col-span-12 lg:col-span-3 h-64">
                                <AnalystNotes alertId={selectedAlert.id} onSave={handleSaveNote} />
                            </div>
                        </div>
                    )}
                </div>

                <ReplayController
                    historyLength={history.length}
                    currentStep={currentStep}
                    onStepChange={(s) => { setIsPlaying(false); setCurrentStep(s); }}
                    isPlaying={isPlaying}
                    onTogglePlay={() => setIsPlaying(!isPlaying)}
                    onReset={() => { setIsPlaying(false); setCurrentStep(history.length - 1); }}
                />

                <VoiceControl onCommand={handleVoiceCommand} />
            </main>
        </div>
    );
};

export default App;
