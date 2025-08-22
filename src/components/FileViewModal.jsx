// components/FileViewModal.jsx
'use client';
import { useState, useEffect } from 'react';
import { X, Download, ChevronLeft, ChevronRight } from 'lucide-react';

export default function FileViewModal({ 
  filePath, 
  onClose, 
  filesList = [], 
  currentDirectory 
}) {
  const [error, setError] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Find the current file index in the list
  useEffect(() => {
    if (filesList.length > 0 && filePath) {
      // Extract filename from full path
      const fileName = filePath.split('/').pop() || filePath.split('\\').pop();
      const index = filesList.findIndex(file => file.name === fileName);
      setCurrentIndex(index !== -1 ? index : 0);
    }
  }, [filePath, filesList]);
  
  // Get current file
  const currentFile = filesList[currentIndex] || {};
  
  // Get full path for current file
  const getFullPath = () => {
    if (!currentFile.name) return filePath || '';
    
    // Extract filename from full path
    const fileName = filePath ? (filePath.split('/').pop() || filePath.split('\\').pop()) : '';
    if (currentFile.name === fileName) return filePath;
    
    return currentDirectory === '/' 
      ? `/${currentFile.name}` 
      : `${currentDirectory}/${currentFile.name}`;
  };
  
  const fullPath = getFullPath();
  const fileName = currentFile.name || (fullPath ? (fullPath.split('/').pop() || fullPath.split('\\').pop()) : 'Unknown file');
  const fileExtension = fileName ? fileName.substring(fileName.lastIndexOf('.')).toLowerCase() : '';
  
  // Check if file is viewable (images and videos only)
  const isViewableFile = (file) => {
    if (!file || file.type === 'folder') return false;
    
    const extension = file.name ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase() : '';
    const supportedExtensions = [
      // Images
      '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', '.ico', '.tiff', '.tif',
      // Videos  
      '.mp4', '.webm', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.m4v'
    ];
    
    return supportedExtensions.includes(extension);
  };
  
  // Navigation handlers
  const handlePrevious = () => {
    for (let i = currentIndex - 1; i >= 0; i--) {
      if (isViewableFile(filesList[i])) {
        setCurrentIndex(i);
        break;
      }
    }
  };
  
  const handleNext = () => {
    for (let i = currentIndex + 1; i < filesList.length; i++) {
      if (isViewableFile(filesList[i])) {
        setCurrentIndex(i);
        break;
      }
    }
  };
  
  // Reset loading state when file changes
  useEffect(() => {
  
    setError('');
  }, [currentIndex, fullPath]);

  
  // Keyboard navigation
  useEffect(() => {
    const handleKeyPress = (e) => {
      switch (e.key) {
        case 'Escape':
          onClose();
          break;
        case 'ArrowLeft':
          e.preventDefault();
          handlePrevious();
          break;
        case 'ArrowRight':
          e.preventDefault();
          handleNext();
          break;
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [currentIndex, filesList]);

  // Check navigation availability
  const hasPrevious = filesList.slice(0, currentIndex).some(isViewableFile);
  const hasNext = filesList.slice(currentIndex + 1).some(isViewableFile);
  const viewableFilesCount = filesList.filter(isViewableFile).length;

  const renderContent = () => {
    if (!fullPath) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="text-center text-white">
            <p className="text-lg">No file selected</p>
          </div>
        </div>
      );
    }

    const previewUrl = `/api/files/preview?path=${encodeURIComponent(fullPath)}`;
    console.log('Preview URL:', previewUrl);
    console.log('Full Path:', fullPath);
    console.log('Current File:', currentFile);
  
    
    // Show error
    if (error) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="text-center text-white max-w-md px-6">
            <div className="mb-4 text-red-400">
              <svg className="mx-auto h-12 w-12" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="mb-2 text-lg font-medium">Failed to load file</p>
            <p className="mb-6 text-sm text-gray-300">{error}</p>
            <div className="space-x-3">
              <button 
                onClick={() => {
                  setError('');
                }}
                className="rounded bg-white/10 px-4 py-2 text-sm font-medium text-white hover:bg-white/20 transition-colors"
              >
                Retry
              </button>
              <a 
                href={`/api/files/download?path=${encodeURIComponent(fullPath)}`} 
                download
                className="inline-block rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
              >
                Download
              </a>
            </div>
          </div>
        </div>
      );
    }
    
    // Check if current file is supported
    if (!isViewableFile(currentFile)) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="text-center text-white max-w-md px-6">
            <p className="mb-2 text-lg font-medium">File type not supported</p>
            <p className="mb-6 text-sm text-gray-300">
              Only images and videos can be viewed. File type: {fileExtension || 'unknown'}
            </p>
            <a 
              href={`/api/files/download?path=${encodeURIComponent(fullPath)}`} 
              download
              className="inline-block rounded bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700 transition-colors"
            >
              <Download size={16} className="mr-2 inline" />
              Download File
            </a>
          </div>
        </div>
      );
    }
    
    // Render images
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.ico', '.tiff', '.tif'].includes(fileExtension)) {
      return (
        <div className="flex h-full w-full items-center justify-center p-4">
          <img 
            src={previewUrl} 
            alt={fileName} 
            className="max-h-full max-w-full object-contain shadow-2xl rounded"
            onLoad={() => {
              console.log('Image loaded successfully');
              setError('');
            }}
            onError={(e) => {
              console.error('Image load error:', e);
              setError('Failed to load image. The file might be corrupted or too large.');
            }}
          />
        </div>
      );
    }
    
    // Render SVG
    if (fileExtension === '.svg') {
      return (
        <div className="flex h-full w-full items-center justify-center p-4">
          <div className="max-h-full max-w-full">
            <object 
              data={previewUrl} 
              type="image/svg+xml" 
              className="h-full w-full shadow-2xl rounded"
              onLoad={() => {
                setError('');
              }}
            >
              <img 
                src={previewUrl} 
                alt={fileName}
                onLoad={() => {
                  setError('');
                }}
                onError={() => {
                  setError('Failed to load SVG file.');
                }}
              />
            </object>
          </div>
        </div>
      );
    }
    
    // Render videos
    if (['.mp4', '.webm', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.m4v'].includes(fileExtension)) {
      return (
        <div className="flex h-full w-full items-center justify-center p-4">
          <video 
            src={previewUrl}
            className="max-h-full max-w-full shadow-2xl rounded"
            controls
            preload="metadata"
            onLoadedData={() => {
              console.log('Video loaded successfully');
              setError('');
            }}
            onError={(e) => {
              console.error('Video load error:', e.target.error);
              setError(`Failed to load video: ${e.target.error?.message || 'Unsupported format or corrupted file'}`);
            }}
            onCanPlay={() => {
              setError('');
            }}
          >
            <source src={previewUrl} />
            <p className="text-white">Your browser does not support video playback.</p>
          </video>
        </div>
      );
    }
    
    setError('File type not supported for viewing.');
    return null;
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95">
      {/* Header */}
      <div className="absolute left-0 right-0 top-0 z-20 bg-black/80 backdrop-blur-sm">
        <div className="flex items-center justify-between px-6 py-4">
          <div className="flex-1 min-w-0 mr-4">
            <h3 className="truncate text-lg font-semibold text-white">
              {fileName}
            </h3>
            <div className="flex items-center space-x-4 text-sm text-gray-300">
              {viewableFilesCount > 1 && (
                <span>{currentIndex + 1} of {filesList.length} files</span>
              )}
              {currentFile.size && (
                <span>{formatFileSize(currentFile.size)}</span>
              )}
              {fileExtension && (
                <span className="uppercase">{fileExtension.substring(1)}</span>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <a 
              href={`/api/files/download?path=${encodeURIComponent(fullPath)}`} 
              download
              className="rounded-lg p-2 text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title="Download file"
            >
              <Download size={20} />
            </a>
            <button 
              onClick={onClose}
              className="rounded-lg p-2 text-white/70 hover:text-white hover:bg-white/10 transition-colors"
              title="Close (Esc)"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      </div>
      
      {/* Main content */}
      <div className="relative h-full w-full pt-20">
        {renderContent()}
        
        {/* Navigation buttons */}
        {viewableFilesCount > 1 && (
          <>
            {hasPrevious && (
              <button 
                onClick={handlePrevious}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-3 text-white/80 hover:text-white hover:bg-black/70 backdrop-blur-sm transition-all"
                title="Previous file (← Arrow Key)"
              >
                <ChevronLeft size={24} />
              </button>
            )}
            {hasNext && (
              <button 
                onClick={handleNext}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-black/50 p-3 text-white/80 hover:text-white hover:bg-black/70 backdrop-blur-sm transition-all"
                title="Next file (→ Arrow Key)"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </>
        )}
        
        {/* File counter */}
        {viewableFilesCount > 1 && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-4 py-2 text-sm text-white backdrop-blur-sm">
            {currentIndex + 1} / {filesList.length}
          </div>
        )}
      </div>
      
      {/* Background overlay - click to close */}
      <div 
        className="absolute inset-0 -z-10" 
        onClick={onClose}
        aria-label="Close modal"
      />
    </div>
  );
}

// Helper function to format file size
function formatFileSize(bytes) {
  if (!bytes || bytes === 0) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}