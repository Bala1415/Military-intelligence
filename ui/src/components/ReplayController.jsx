import React from 'react';
import { Clock, Play, Pause, RotateCcw } from 'lucide-react';

const ReplayController = ({ historyLength, currentStep, onStepChange, isPlaying, onTogglePlay, onReset }) => {
    return (
        <div className="bg-military-800 border-t border-military-700 p-4 flex items-center space-x-4">
            <div className="flex items-center space-x-2">
                <button
                    onClick={onTogglePlay}
                    className="p-2 rounded-full bg-military-700 hover:bg-military-600 text-white transition-colors"
                >
                    {isPlaying ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <button
                    onClick={onReset}
                    className="p-2 rounded-full bg-military-700 hover:bg-military-600 text-white transition-colors"
                >
                    <RotateCcw size={16} />
                </button>
            </div>

            <div className="flex-1 flex items-center space-x-3">
                <span className="text-xs text-military-400 font-mono">LIVE</span>
                <input
                    type="range"
                    min="0"
                    max={historyLength}
                    value={currentStep}
                    onChange={(e) => onStepChange(parseInt(e.target.value))}
                    className="flex-1 h-2 bg-military-700 rounded-lg appearance-none cursor-pointer accent-accent-500"
                />
                <span className="text-xs text-military-400 font-mono">-{historyLength - currentStep}s</span>
            </div>

            <div className="flex items-center text-military-300 text-xs font-mono">
                <Clock size={14} className="mr-2" />
                REPLAY MODE
            </div>
        </div>
    );
};

export default ReplayController;
