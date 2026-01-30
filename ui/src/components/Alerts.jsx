import React from 'react';
import { AlertTriangle, CheckCircle, Clock } from 'lucide-react';

const AlertItem = ({ alert, onInvestigate, onDismiss }) => {
    // Handle both new and old data structures for compatibility
    const level = alert.severity || alert.level || 'MEDIUM';
    const title = alert.title || alert.type || 'Alert';
    const message = alert.description || alert.message || 'No details available';
    const time = alert.timestamp || alert.time || 'Now';
    const details = alert.details || {};
    
    const color = level === 'CRITICAL' ? 'bg-red-600' : level === 'HIGH' ? 'bg-orange-500' : 'bg-military-500';
    
    return (
        <div className="flex items-start space-x-3 p-3 bg-military-800 rounded-lg mb-2 border border-military-700 animate-fade-in hover:bg-military-700/50 transition-colors">
            <div className={`p-2 rounded-full ${color} text-white mt-1 shrink-0`}>
                <AlertTriangle size={16} />
            </div>
            <div className="flex-1 min-w-0">
                <div className="flex justify-between items-start">
                    <h4 className="font-bold text-white text-sm truncate pr-2">{title}</h4>
                    <span className="text-[10px] text-military-400 flex items-center shrink-0 whitespace-nowrap">
                        <Clock size={10} className="mr-1" /> {time}
                    </span>
                </div>
                
                {/* Cause/Description */}
                <p className="text-xs text-military-300 mt-1 mb-2 leading-relaxed">{message}</p>
                
                {/* Specific Reason/Cause from details */}
                {(details.Reason || details.Cause || details.Confidence || details.Pattern) && (
                    <div className="mb-2 grid grid-cols-2 gap-x-2 gap-y-1">
                         {details.Confidence && (
                            <div className="flex items-center text-xs">
                                <span className="text-military-400 uppercase tracking-wider font-bold text-[10px] w-16 shrink-0">Confidence:</span>
                                <span className="text-accent-400 font-mono font-bold bg-military-900 px-1 py-0.5 rounded">{details.Confidence}</span>
                            </div>
                        )}
                        {details.Pattern && (
                             <div className="flex items-center text-xs col-span-2">
                                <span className="text-military-400 uppercase tracking-wider font-bold text-[10px] w-16 shrink-0">Anomaly:</span>
                                <span className="text-white font-mono bg-military-900 px-1 py-0.5 rounded text-[10px] tracking-tight">{details.Pattern}</span>
                            </div>
                        )}
                        {details.Reason && (
                            <div className="flex items-center text-xs col-span-2">
                                <span className="text-military-400 uppercase tracking-wider font-bold text-[10px] w-16 shrink-0">Reason:</span>
                                <span className="text-accent-400 font-mono bg-military-900 px-1 py-0.5 rounded">{details.Reason}</span>
                            </div>
                        )}
                        {details.Zone && (
                             <div className="flex items-center text-xs">
                                <span className="text-military-400 uppercase tracking-wider font-bold text-[10px] w-16 shrink-0">Zone:</span>
                                <span className="text-white font-mono bg-military-900 px-1 py-0.5 rounded">{details.Zone}</span>
                            </div>
                        )}
                    </div>
                )}
                
                <div className="mt-2 flex space-x-2">
                    <button 
                        onClick={() => onInvestigate(alert)} 
                        className="text-[10px] bg-military-700 hover:bg-military-600 border border-military-600 px-3 py-1.5 rounded text-white transition-colors uppercase tracking-wider"
                    >
                        Investigate
                    </button>
                    <button 
                        onClick={() => onDismiss(alert)} 
                        className="text-[10px] bg-transparent hover:bg-red-900/30 border border-military-600 hover:border-red-800 text-military-300 hover:text-red-400 px-3 py-1.5 rounded transition-colors uppercase tracking-wider"
                    >
                        Dismiss
                    </button>
                </div>
            </div>
        </div>
    );
};

const Alerts = ({ alerts = [], onInvestigate, onDismiss }) => {
    return (
        <div className="h-full flex flex-col bg-military-900 rounded-lg border border-military-700 overflow-hidden">
            <div className="p-3 bg-military-800 border-b border-military-700 flex justify-between items-center flex-shrink-0">
                <h3 className="font-bold text-white">Active Alerts</h3>
                <span className="bg-accent-600 text-white text-xs px-2 py-0.5 rounded-full">{alerts.length} New</span>
            </div>
            <div className="flex-1 overflow-y-auto p-3 custom-scrollbar min-h-0">
                {alerts.map((alert, index) => (
                    <AlertItem key={alert.id || index} alert={alert} onInvestigate={onInvestigate} onDismiss={onDismiss} />
                ))}
                {alerts.length === 0 && (
                    <div className="text-center text-military-500 mt-10 text-sm">No active threats detected.</div>
                )}
            </div>
            <div className="p-3 bg-military-800 border-t border-military-700 flex-shrink-0">
                <h3 className="font-bold text-white mb-2">Commander Tasks</h3>
                <div className="space-y-2">
                    <div className="flex items-center text-sm text-military-300">
                        <CheckCircle size={14} className="mr-2 text-green-500" /> Review Sector 4 Footage
                    </div>
                    <div className="flex items-center text-sm text-military-300">
                        <CheckCircle size={14} className="mr-2 text-military-500" /> Authorize Drone Deploy
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Alerts;
