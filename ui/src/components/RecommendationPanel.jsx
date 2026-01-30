import React from 'react';
import { Lightbulb, Check, X, Send } from 'lucide-react';

const RecommendationPanel = ({ recommendations = [], onApprove, onDismiss }) => {
    return (
        <div className="bg-military-800 rounded-lg border border-military-700 h-full flex flex-col overflow-hidden">
            <div className="p-3 bg-military-700 border-b border-military-600 flex items-center">
                <Lightbulb size={14} className="mr-2 text-yellow-500" />
                <h3 className="font-bold text-white text-sm">AI Recommendations</h3>
            </div>
            <div className="flex-1 p-3 space-y-2 overflow-y-auto custom-scrollbar">
                {recommendations.map((rec, index) => (
                    <div key={index} className="bg-military-900 p-2 rounded border border-military-700 flex items-center justify-between group">
                        <span className="text-xs text-military-200">{rec}</span>
                        <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-opacity">
                            <button
                                onClick={() => onApprove && onApprove(rec)}
                                className="p-1 bg-green-900/50 text-green-500 hover:bg-green-800 rounded transition-colors"
                            >
                                <Check size={12} />
                            </button>
                            <button
                                onClick={() => onDismiss && onDismiss(rec)}
                                className="p-1 bg-red-900/50 text-red-500 hover:bg-red-800 rounded transition-colors"
                            >
                                <X size={12} />
                            </button>
                        </div>
                    </div>
                ))}
                {recommendations.length === 0 && (
                    <div className="text-center text-military-500 mt-4 text-xs italic">
                        No active recommendations.
                    </div>
                )}
            </div>
            <div className="p-2 bg-military-900 border-t border-military-700">
                <button className="w-full py-1.5 bg-accent-600 hover:bg-accent-700 text-white text-xs font-bold rounded flex items-center justify-center transition-colors">
                    <Send size={12} className="mr-2" />
                    EXECUTE ALL
                </button>
            </div>
        </div>
    );
};

export default RecommendationPanel;
