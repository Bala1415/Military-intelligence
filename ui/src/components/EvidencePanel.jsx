import React from 'react';
import { Camera, Share2, Download } from 'lucide-react';

const EvidencePanel = ({ evidence }) => {
    if (!evidence) return (
        <div className="bg-military-800 rounded-lg border border-military-700 h-full flex items-center justify-center text-military-500 text-sm italic">
            Evidence correlation pending...
        </div>
    );

    return (
        <div className="bg-military-800 rounded-lg border border-military-700 h-full flex flex-col overflow-hidden animate-fade-in">
            <div className="p-3 bg-military-700 border-b border-military-600 flex items-center justify-between">
                <h3 className="font-bold text-white text-sm flex items-center">
                    <Camera size={14} className="mr-2 text-accent-500" />
                    Evidence Correlation
                </h3>
                <div className="flex space-x-2">
                    <button className="text-military-400 hover:text-white"><Share2 size={12} /></button>
                    <button className="text-military-400 hover:text-white"><Download size={12} /></button>
                </div>
            </div>
            <div className="flex-1 p-3 space-y-3 overflow-y-auto custom-scrollbar">
                <div className="relative aspect-video bg-black rounded border border-military-600 overflow-hidden group">
                    <div className="absolute inset-0 flex items-center justify-center text-military-600">
                        <Camera size={32} className="opacity-20" />
                    </div>
                    <div className="absolute top-2 left-2 bg-accent-600/80 text-[10px] px-1.5 py-0.5 rounded font-bold">LIVE SNAPSHOT</div>
                    <div className="absolute bottom-2 right-2 text-[10px] text-military-400 font-mono">CAM-04 // SEC-7</div>
                    {/* In a real app, this would be an <img> tag */}
                </div>

                <div className="grid grid-cols-2 gap-2">
                    <div className="bg-military-900 p-2 rounded border border-military-700 text-center">
                        <div className="text-[9px] text-military-400 uppercase font-bold mb-1">Graph State</div>
                        <div className="h-16 bg-military-800 rounded border border-military-700 flex items-center justify-center">
                            <div className="w-8 h-8 rounded-full border-2 border-accent-500 border-dashed animate-spin-slow"></div>
                        </div>
                    </div>
                    <div className="bg-military-900 p-2 rounded border border-military-700 text-center">
                        <div className="text-[9px] text-military-400 uppercase font-bold mb-1">Map Focus</div>
                        <div className="h-16 bg-military-800 rounded border border-military-700 flex items-center justify-center">
                            <div className="w-6 h-6 bg-accent-600/30 rounded-full flex items-center justify-center">
                                <div className="w-2 h-2 bg-accent-500 rounded-full"></div>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-[10px] text-military-400 italic text-center">
                    Cross-referenced with 3 sensors and historical patterns.
                </div>
            </div>
        </div>
    );
};

export default EvidencePanel;
