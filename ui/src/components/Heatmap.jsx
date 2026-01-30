import React from 'react';

const Heatmap = ({ data = [] }) => {
    // Default 5x5 grid if data is empty
    const grid = data.length > 0 ? data : [
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1],
        [1, 1, 1, 1, 1]
    ];

    const getColor = (value) => {
        if (value >= 8) return 'bg-red-600';
        if (value >= 6) return 'bg-orange-500';
        if (value >= 4) return 'bg-yellow-500';
        return 'bg-green-500';
    };

    return (
        <div className="h-full w-full bg-military-900 rounded-lg border border-military-700 p-4 flex flex-col">
            <h3 className="text-white font-bold mb-2">Risk Heatmap</h3>
            <div className="flex-1 grid grid-cols-5 gap-1">
                {grid.flat().map((val, i) => (
                    <div key={i} className={`h-full w-full rounded ${getColor(val)} opacity-80 hover:opacity-100 transition-opacity cursor-pointer`} title={`Risk Score: ${val}`}></div>
                ))}
            </div>
            <div className="flex justify-between mt-2 text-xs text-military-400">
                <span>Low Risk</span>
                <span>High Risk</span>
            </div>
        </div>
    );
};

export default Heatmap;
