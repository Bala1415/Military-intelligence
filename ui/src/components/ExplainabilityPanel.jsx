import React from 'react';
import { Info, Target, Zap, TrendingUp, ShieldCheck } from 'lucide-react';

const ExplainabilityPanel = ({ alert }) => {
    if (!alert) return (
        <div className="bg-military-800 rounded-lg border border-military-700 h-full flex items-center justify-center text-military-500 text-sm italic">
            Select an alert to see analysis
        </div>
    );

    return (
        <div className="bg-military-800 rounded-lg border border-military-700 h-full flex flex-col overflow-hidden animate-fade-in">
            <div className="p-3 bg-military-700 border-b border-military-600 flex items-center">
                <Info size={14} className="mr-2 text-accent-500" />
                <h3 className="font-bold text-white text-sm">Alert Explainability</h3>
            </div>
            <div className="flex-1 p-4 space-y-4 overflow-y-auto custom-scrollbar">
                <div className="grid grid-cols-2 gap-3">
                    <div className="bg-military-900 p-2 rounded border border-military-700">
                        <div className="text-[10px] text-military-400 uppercase font-bold flex items-center">
                            <Target size={10} className="mr-1" /> Pattern
                        </div>
                        <div className="text-sm text-white font-mono">{alert.pattern || 'Unknown'}</div>
                    </div>
                    <div className="bg-military-900 p-2 rounded border border-military-700">
                        <div className="text-[10px] text-military-400 uppercase font-bold flex items-center">
                            <Zap size={10} className="mr-1" /> Confidence
                        </div>
                        <div className="text-sm text-accent-500 font-mono">{(alert.confidence * 100).toFixed(0)}%</div>
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="text-[10px] text-military-400 uppercase font-bold">Entities Involved</div>
                    <div className="flex flex-wrap gap-2">
                        {alert.entities?.map((entity, i) => (
                            <span key={i} className="px-2 py-0.5 bg-military-700 rounded text-[11px] text-white border border-military-600">
                                {entity}
                            </span>
                        ))}
                    </div>
                </div>

                <div className="space-y-2">
                    <div className="text-[10px] text-military-400 uppercase font-bold flex items-center justify-between">
                        <span>Temporal Deviation</span>
                        <span className="text-accent-500">{alert.deviation}%</span>
                    </div>
                    <div className="w-full bg-military-900 h-1.5 rounded-full overflow-hidden">
                        <div
                            className="bg-accent-600 h-full transition-all duration-1000"
                            style={{ width: `${alert.deviation}%` }}
                        ></div>
                    </div>
                </div>

                <div className="p-2 bg-military-900/50 rounded border border-military-700/50">
                    <div className="text-[10px] text-military-400 uppercase font-bold mb-1 flex items-center">
                        <ShieldCheck size={10} className="mr-1" /> Analyst Recommendation
                    </div>
                    <p className="text-xs text-military-300 italic leading-relaxed">
                        {alert.message}
                    </p>
                </div>
            </div>
        </div>
    );
};

export default ExplainabilityPanel;
