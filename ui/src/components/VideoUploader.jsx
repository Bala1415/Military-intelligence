import React, { useState } from 'react';
import { Upload, Video, RefreshCw, Play, Square } from 'lucide-react';

const VideoUploader = () => {
    const [selectedFile, setSelectedFile] = useState(null);
    const [uploading, setUploading] = useState(false);
    const [currentMode, setCurrentMode] = useState('simulator');
    const [uploadStatus, setUploadStatus] = useState('');

    const handleFileSelect = (event) => {
        const file = event.target.files[0];
        if (file && file.type.startsWith('video/')) {
            setSelectedFile(file);
            setUploadStatus('');
        } else {
            setUploadStatus('Please select a valid video file');
        }
    };

    const handleUpload = async () => {
        if (!selectedFile) {
            setUploadStatus('Please select a file first');
            return;
        }

        setUploading(true);
        setUploadStatus('Uploading video...');

        const formData = new FormData();
        formData.append('file', selectedFile);

        try {
            const response = await fetch('http://localhost:8000/upload_video', {
                method: 'POST',
                body: formData,
            });

            const data = await response.json();

            if (data.status === 'success') {
                setUploadStatus(`✓ ${data.message}`);
                setCurrentMode('video');
            } else {
                setUploadStatus(`✗ Upload failed: ${data.message}`);
            }
        } catch (error) {
            setUploadStatus(`✗ Error: ${error.message}`);
        } finally {
            setUploading(false);
        }
    };

    const switchMode = async (mode) => {
        try {
            const response = await fetch(`http://localhost:8000/switch_mode/${mode}`, {
                method: 'POST',
            });

            const data = await response.json();

            if (data.status === 'success') {
                setCurrentMode(mode);
                setUploadStatus(`Switched to ${mode} mode`);
            } else {
                setUploadStatus(`✗ ${data.message}`);
            }
        } catch (error) {
            setUploadStatus(`✗ Error: ${error.message}`);
        }
    };

    return (
        <div className="fixed top-20 right-6 z-50 bg-military-800 border border-military-700 rounded-lg p-4 w-80 shadow-2xl">
            <div className="flex items-center justify-between mb-3">
                <h3 className="text-sm font-bold text-white uppercase tracking-wide flex items-center">
                    <Video size={16} className="mr-2 text-accent-500" />
                    Video Upload
                </h3>
                <div className="flex items-center space-x-1 text-[10px]">
                    <div className={`w-2 h-2 rounded-full ${currentMode === 'simulator' ? 'bg-green-500 animate-pulse' : 'bg-gray-500'}`}></div>
                    <span className="text-military-400">{currentMode.toUpperCase()}</span>
                </div>
            </div>

            {/* File Input */}
            <div className="mb-3">
                <label className="block text-xs text-military-400 mb-2">Select Video File</label>
                <div className="relative">
                    <input
                        type="file"
                        accept="video/*"
                        onChange={handleFileSelect}
                        className="hidden"
                        id="video-upload"
                        disabled={uploading}
                    />
                    <label
                        htmlFor="video-upload"
                        className="flex items-center justify-center px-3 py-2 bg-military-900 border border-military-600 rounded cursor-pointer hover:bg-military-700 transition-colors"
                    >
                        <Upload size={14} className="mr-2" />
                        <span className="text-xs text-white truncate">
                            {selectedFile ? selectedFile.name : 'Choose video file'}
                        </span>
                    </label>
                </div>
            </div>

            {/* Upload Button */}
            <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="w-full mb-3 px-4 py-2 bg-accent-600 hover:bg-accent-700 disabled:bg-military-700 disabled:cursor-not-allowed text-white text-xs font-semibold rounded transition-colors flex items-center justify-center"
            >
                {uploading ? (
                    <>
                        <RefreshCw size={14} className="mr-2 animate-spin" />
                        Processing...
                    </>
                ) : (
                    <>
                        <Play size={14} className="mr-2" />
                        Start Analysis
                    </>
                )}
            </button>

            {/* Status Message */}
            {uploadStatus && (
                <div className={`text-[10px] p-2 rounded mb-3 ${
                    uploadStatus.startsWith('✓') 
                        ? 'bg-green-900/30 text-green-400 border border-green-700' 
                        : uploadStatus.startsWith('✗')
                        ? 'bg-red-900/30 text-red-400 border border-red-700'
                        : 'bg-blue-900/30 text-blue-400 border border-blue-700'
                }`}>
                    {uploadStatus}
                </div>
            )}

            {/* Mode Toggle */}
            <div className="border-t border-military-700 pt-3">
                <label className="block text-xs text-military-400 mb-2">Mode Control</label>
                <div className="grid grid-cols-2 gap-2">
                    <button
                        onClick={() => switchMode('simulator')}
                        className={`px-3 py-1.5 text-[10px] font-semibold rounded transition-colors ${
                            currentMode === 'simulator'
                                ? 'bg-green-600 text-white'
                                : 'bg-military-900 text-military-400 hover:bg-military-700'
                        }`}
                    >
                        SIMULATOR
                    </button>
                    <button
                        onClick={() => switchMode('video')}
                        disabled={!selectedFile}
                        className={`px-3 py-1.5 text-[10px] font-semibold rounded transition-colors ${
                            currentMode === 'video'
                                ? 'bg-accent-600 text-white'
                                : 'bg-military-900 text-military-400 hover:bg-military-700 disabled:opacity-50 disabled:cursor-not-allowed'
                        }`}
                    >
                        VIDEO
                    </button>
                </div>
            </div>
        </div>
    );
};

export default VideoUploader;
