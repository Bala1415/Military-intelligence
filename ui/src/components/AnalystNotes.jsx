import React, { useState } from 'react';
import { FileText, Save, History } from 'lucide-react';

const AnalystNotes = ({ alertId, onSave }) => {
    const [note, setNote] = useState('');

    const handleSave = () => {
        if (onSave) onSave(alertId, note);
        setNote('');
    };

    return (
        <div className="bg-military-800 rounded-lg border border-military-700 h-full flex flex-col overflow-hidden">
            <div className="p-3 bg-military-700 border-b border-military-600 flex items-center justify-between">
                <h3 className="font-bold text-white text-sm flex items-center">
                    <FileText size={14} className="mr-2 text-blue-500" />
                    Analyst Notes
                </h3>
                <button className="text-military-400 hover:text-white"><History size={12} /></button>
            </div>
            <div className="flex-1 p-3 flex flex-col space-y-3">
                <textarea
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder="Enter observation notes..."
                    className="flex-1 bg-military-900 border border-military-700 rounded p-2 text-xs text-white focus:outline-none focus:border-accent-500 resize-none custom-scrollbar"
                ></textarea>
                <button
                    onClick={handleSave}
                    disabled={!note.trim()}
                    className="w-full py-1.5 bg-military-700 hover:bg-military-600 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold rounded flex items-center justify-center transition-colors"
                >
                    <Save size={12} className="mr-2" />
                    SAVE OBSERVATION
                </button>
            </div>
        </div>
    );
};

export default AnalystNotes;
