import React, { useState, useEffect } from 'react';
import { Mic, MicOff } from 'lucide-react';

const VoiceControl = ({ onCommand }) => {
    const [isListening, setIsListening] = useState(false);
    const [transcript, setTranscript] = useState('');
    const [recognition, setRecognition] = useState(null);

    useEffect(() => {
        if ('webkitSpeechRecognition' in window) {
            const recognition = new window.webkitSpeechRecognition();
            recognition.continuous = false;
            recognition.lang = 'en-US';
            recognition.interimResults = false;

            recognition.onstart = () => {
                setIsListening(true);
            };

            recognition.onend = () => {
                setIsListening(false);
            };

            recognition.onresult = (event) => {
                const command = event.results[0][0].transcript;
                setTranscript(command);
                console.log('Voice Command:', command);
                if (onCommand) {
                    onCommand(command);
                }
            };

            setRecognition(recognition);
        } else {
            console.warn('Web Speech API not supported in this browser.');
        }
    }, [onCommand]);

    const toggleListening = () => {
        if (recognition) {
            if (isListening) {
                recognition.stop();
            } else {
                recognition.start();
            }
        }
    };

    return (
        <div className="fixed bottom-4 right-4 z-50">
            <button
                onClick={toggleListening}
                className={`p-4 rounded-full shadow-lg transition-colors ${isListening ? 'bg-red-600 animate-pulse' : 'bg-military-700 hover:bg-military-600'
                    }`}
                title={isListening ? 'Listening...' : 'Start Voice Command'}
            >
                {isListening ? <Mic className="text-white" /> : <MicOff className="text-gray-400" />}
            </button>
            {transcript && (
                <div className="absolute bottom-16 right-0 bg-black/80 text-white p-2 rounded text-sm w-48 text-center">
                    "{transcript}"
                </div>
            )}
        </div>
    );
};

export default VoiceControl;
