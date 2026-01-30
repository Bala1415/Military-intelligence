import React from 'react';
import { Clock, MapPin, User } from 'lucide-react';

const ActivityTimeline = ({ events = [], onEventClick }) => {
    return (
        <div className="bg-military-800 rounded-lg border border-military-700 h-full flex flex-col overflow-hidden max-h-full">
            <div className="p-3 bg-military-700 border-b border-military-600 flex items-center justify-between flex-shrink-0">
                <h3 className="font-bold text-white text-sm flex items-center">
                    <Clock size={14} className="mr-2 text-accent-500" />
                    Activity Timeline
                </h3>
            </div>
            <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar min-h-0">
                {events.length === 0 ? (
                    <div className="text-center text-military-500 mt-10 text-sm">Waiting for activity...</div>
                ) : (
                    events.map((event, index) => (
                    <div
                        key={index}
                        onClick={() => onEventClick && onEventClick(event)}
                        className="flex items-start space-x-3 p-2 rounded hover:bg-military-700 cursor-pointer transition-colors border-l-2 border-accent-500"
                    >
                        <div className="text-xs font-mono text-accent-400 mt-1 whitespace-nowrap font-bold">
                            {event.time}
                        </div>
                        <div className="flex-1">
                            <div className="flex items-center text-xs font-bold text-white">
                                <User size={10} className="mr-1 text-military-400" />
                                {event.unit}
                            </div>
                            <div className="text-[11px] text-military-300">
                                {event.event} <span className="text-accent-400">{event.zone}</span>
                            </div>
                        </div>
                        <MapPin size={12} className="text-military-500" />
                    </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default ActivityTimeline;
