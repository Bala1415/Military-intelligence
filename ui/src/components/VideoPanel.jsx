import React, { useRef, useEffect, useState } from 'react';
import { Upload, Video, RefreshCw, Play } from 'lucide-react';

const VideoPanel = ({ isFullScreen, onToggleFullScreen }) => {
    // If props are provided, use them. Otherwise behave locally (optional fallback, but better to lift state fully)
    // For now, let's assume props are always provided by App.jsx
    
    return (
        <div 
            className={`bg-military-900 rounded-lg overflow-hidden border border-military-700 relative transition-all duration-300 ${
                isFullScreen 
                ? 'fixed inset-0 z-[1000] m-0 rounded-none w-screen h-screen' 
                : 'h-full w-full'
            }`}
            onClick={onToggleFullScreen}
        >
            {/* Mode Indicator - Adjusted z-index */}
            <div className="absolute top-2 left-2 z-20 flex items-center space-x-2">
                <div className="text-white text-xs px-2 py-1 rounded flex items-center space-x-1 bg-accent-600 animate-pulse">
                    <Video size={12} />
                    <span>LIVE ANALYSIS</span>
                </div>
            </div>

            <div className="absolute top-2 right-2 text-white text-xs bg-black/50 px-2 py-1 rounded z-10 pointer-events-none">
                {isFullScreen ? "Click to Exit Fullscreen" : "Click to Expand"}
            </div>

            {/* Video Stream */}
            <div className="w-full h-full bg-black flex items-center justify-center">
                <img 
                    src="http://localhost:8000/video_feed"
                    alt="Video Analysis"
                    className={`object-contain ${isFullScreen ? 'h-screen w-auto max-w-full' : 'w-full h-full'}`}
                    style={{ imageRendering: 'auto' }}
                />
            </div>
            
            <div className="absolute bottom-2 left-2 bg-red-600 text-white text-xs px-2 py-1 rounded flex items-center animate-pulse pointer-events-none">
                <div className="w-2 h-2 bg-white rounded-full mr-2"></div>
                LIVE FEED
            </div>
        </div>
    );
};

export default VideoPanel;
