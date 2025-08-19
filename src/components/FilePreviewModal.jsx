// components/FileViewModal.jsx
'use client';
import { useState, useEffect, useRef } from 'react';
import { X, Download, ChevronLeft, ChevronRight } from 'lucide-react';
import path from 'path';

export default function FileViewModal({ 
  filePath, 
  onClose, 
  filesList = [], 
  currentDirectory 
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState('');
  const [currentIndex, setCurrentIndex] = useState(0);
  
  // Debug logging
  console.log('FileViewModal props:', { filePath, currentDirectory, filesListLength: filesList.length });
  
  // Find the current file index in the list
  useEffect(() => {
    if (filesList.length > 0 && filePath) {
      // Extract just the filename from the full path
      const fileName = path.basename(filePath);
      
      console.log('Original filePath:', filePath);
      console.log('Extracted fileName:', fileName);
      console.log('Current directory:', currentDirectory);
      console.log('Available files:', filesList.map(f => ({ name: f.name, type: f.type })));
      
      // Find file by name
      const index = filesList.findIndex(file => file.name === fileName);
      console.log('Found file at index:', index);
      
      if (index !== -1) {
        setCurrentIndex(index);
      } else {
        console.warn('File not found in list:', fileName);
        // Set to 0 as fallback if no file found
        setCurrentIndex(0);
      }
    }
  }, [filePath, filesList, currentDirectory]);
  
  // Get current file
  const currentFile = filesList[currentIndex] || {};
  
  // Use the original filePath for the first load, then construct path for navigation
  const getFullPath = () => {
    if (!currentFile.name) {
      console.log('No current file, using original filePath:', filePath);
      return filePath || '';
    }
    
    // For the initial file, use the passed filePath to maintain consistency
    const fileName = path.basename(filePath);
    if (currentFile.name === fileName) {
      console.log('Using original filePath for current file:', filePath);
      return filePath;
    }
    
    // For navigation to different files, construct new path
    const newPath = currentDirectory === '/' 
      ? `/${currentFile.name}` 
      : `${currentDirectory}/${currentFile.name}`;
    console.log('Constructed new path for navigation:', newPath);
    return newPath;
  };
  
  const fullPath = getFullPath();
  
  console.log('Current file:', currentFile);
  console.log('Full path:', fullPath);
  
  // Handle navigation
  const handlePrevious = () => {
    let newIndex = currentIndex - 1;
    // Skip folders and find previous viewable file
    while (newIndex >= 0) {
      if (isViewableFile(filesList[newIndex])) {
        setCurrentIndex(newIndex);
        break;
      }
      newIndex--;
    }
  };
  
  const handleNext = () => {
    let newIndex = currentIndex + 1;
    // Skip folders and find next viewable file
    while (newIndex < filesList.length) {
      if (isViewableFile(filesList[newIndex])) {
        setCurrentIndex(newIndex);
        break;
      }
      newIndex++;
    }
  };
  
  // Check if file is viewable
  const isViewableFile = (file) => {
    if (!file || file.type === 'folder') return false;
    
    const extension = path.extname(file.name).toLowerCase();
    const viewableExtensions = [
      '.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp', '.svg', 
      '.pdf', '.mp4', '.webm', '.mov',
      '.mp3', '.wav', '.ogg', '.flac',
      '.txt', '.md', '.json', '.html', '.css', '.js'
    ];
    
    return viewableExtensions.includes(extension);
  };
  
  // Count viewable files
  const viewableFilesCount = filesList.filter(isViewableFile).length;
  
  // Get file extension
  const fileExtension = path.extname(currentFile.name || '').toLowerCase();
  
  // Refs for media elements
  const imgRef = useRef(null);
  const videoRef = useRef(null);
  const audioRef = useRef(null);
  const iframeRef = useRef(null);
  
  // Determine content type
  const renderContent = () => {
    if (!fullPath) {
      console.log('No full path available');
      return (
        <div className="flex h-full w-full flex-col items-center justify-center text-center">
          <p className="text-lg font-medium text-gray-700">No file path available</p>
          <p className="mt-1 text-sm text-gray-500">Unable to determine file location</p>
        </div>
      );
    }
    
    // Get filename for display and extension detection
    const fileName = currentFile.name || path.basename(fullPath);
    const fileExtension = path.extname(fileName).toLowerCase();
    
    const previewUrl = `/api/files/preview?path=${encodeURIComponent(filePath)}`;
    console.log('Preview URL:', previewUrl);
    console.log('File extension:', fileExtension);
    
    // Handle loading state
    if (isLoading) {
      return (
        <div className="flex h-full w-full items-center justify-center">
          <div className="text-center">
            <div className="h-12 w-12 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Loading {fileName}...</p>
          </div>
        </div>
      );
    }
    
    // Handle error state
    if (error) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center text-center">
          <div className="mb-4 text-red-500">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-12 w-12" viewBox="0 0 20 20" fill="currentColor">
              <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
          </div>
          <p className="text-lg font-medium text-gray-700">Failed to load preview</p>
          <p className="mt-1 text-sm text-gray-500">{error}</p>
          <div className="mt-4 space-y-2">
            <a 
              href={`/api/files/download?path=${encodeURIComponent(fullPath)}`} 
              download
              className="inline-flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
            >
              <Download size={16} className="mr-2" />
              Download Instead
            </a>
            <button 
              onClick={() => {
                setError('');
                setIsLoading(true);
              }}
              className="ml-2 inline-flex items-center rounded-md bg-gray-600 px-4 py-2 text-sm font-medium text-white hover:bg-gray-700"
            >
              Retry
            </button>
          </div>
        </div>
      );
    }
    
    // Images
    if (['.jpg', '.jpeg', '.png', '.gif', '.webp', '.bmp'].includes(fileExtension)) {
      return (
        <div className="flex h-full w-full items-center justify-center p-4">
          <img 
            ref={imgRef}
            src={previewUrl} 
            alt={currentFile.name} 
            className="max-h-full max-w-full object-contain shadow-lg"
            onLoad={() => {
              console.log('Image loaded successfully');
              setIsLoading(false);
            }}
            onError={(e) => {
              console.error("Image load error:", e);
              setIsLoading(false);
              setError('Failed to load image. The file might be corrupted or the server is unavailable.');
            }}
          />
        </div>
      );
    }
    
    // SVG
    if (fileExtension === '.svg') {
      return (
        <div className="flex h-full w-full items-center justify-center p-4">
          <object 
            data={previewUrl} 
            type="image/svg+xml" 
            className="max-h-full max-w-full object-contain shadow-lg"
            onLoad={() => {
              console.log('SVG loaded successfully');
              setIsLoading(false);
            }}
            onError={() => {
              console.error("SVG load error");
              setIsLoading(false);
              setError('Failed to load SVG file.');
            }}
          >
            <div className="text-center text-gray-500">
              <p>SVG Preview Not Available</p>
              <p className="text-sm">Your browser doesn't support SVG preview</p>
            </div>
          </object>
        </div>
      );
    }
    
    // Video
    if (['.mp4', '.webm', '.mov'].includes(fileExtension)) {
      return (
        <div className="flex h-full w-full items-center justify-center p-4">
          <video 
            ref={videoRef}
            src={previewUrl} 
            controls 
            className="max-h-full max-w-full shadow-lg"
            onLoadedData={() => {
              console.log('Video loaded successfully');
              setIsLoading(false);
            }}
            onError={(e) => {
              console.error("Video load error:", e);
              setIsLoading(false);
              setError('Failed to load video. The format might not be supported.');
            }}
          >
            Your browser does not support video playback.
          </video>
        </div>
      );
    }
    
    // Audio
    if (['.mp3', '.wav', '.ogg', '.flac'].includes(fileExtension)) {
      return (
        <div className="flex h-full w-full flex-col items-center justify-center p-4">
          <div className="mb-6 rounded-full bg-indigo-100 p-8 text-indigo-600">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
          </div>
          <p className="mb-4 text-lg font-medium text-gray-700">{fileName}</p>
          <audio 
            ref={audioRef}
            src={previewUrl} 
            controls 
            className="w-full max-w-md"
            onLoadedData={() => {
              console.log('Audio loaded successfully');
              setIsLoading(false);
            }}
            onError={(e) => {
              console.error("Audio load error:", e);
              setIsLoading(false);
              setError('Failed to load audio file.');
            }}
          >
            Your browser does not support audio playback.
          </audio>
        </div>
      );
    }
    
    // PDF
    if (fileExtension === '.pdf') {
      return (
        <div className="h-full w-full">
          <iframe 
            ref={iframeRef}
            src={`${previewUrl}#toolbar=0&navpanes=0`}
            className="h-full w-full border-0"
            onLoad={() => {
              console.log('PDF loaded successfully');
              setIsLoading(false);
            }}
            onError={() => {
              console.error("PDF load error");
              setIsLoading(false);
              setError('Failed to load PDF file.');
            }}
          >
            <div className="flex h-full items-center justify-center">
              <p>This browser does not support PDF preview.</p>
            </div>
          </iframe>
        </div>
      );
    }
    
    // Text-based files
    if (['.txt', '.md', '.json', '.html', '.css', '.js'].includes(fileExtension)) {
      return (
        <div className="h-full w-full overflow-auto bg-gray-50">
          <iframe 
            ref={iframeRef}
            src={previewUrl}
            className="h-full w-full border-0"
            onLoad={() => {
              console.log('Text file loaded successfully');
              setIsLoading(false);
            }}
            onError={() => {
              console.error("Text file load error");
              setIsLoading(false);
              setError('Failed to load text file.');
            }}
          >
            <div className="p-4 text-center">
              <p>This browser does not support text preview.</p>
            </div>
          </iframe>
        </div>
      );
    }
    
    // Unsupported file type
    setIsLoading(false);
    return (
      <div className="flex h-full w-full flex-col items-center justify-center text-center">
        <div className="mb-4 rounded-full bg-gray-100 p-8 text-gray-500">
          <svg xmlns="http://www.w3.org/2000/svg" className="h-16 w-16" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
        </div>
        <p className="text-lg font-medium text-gray-700">Preview not available</p>
        <p className="mt-1 text-sm text-gray-500">
          File type "{fileExtension}" cannot be previewed.
        </p>
        <a 
          href={`/api/files/download?path=${encodeURIComponent(fullPath)}`} 
          download
          className="mt-4 flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
        >
          <Download size={16} className="mr-2" />
          Download File
        </a>
      </div>
    );
  };

  // Reset loading state when file changes
  useEffect(() => {
    console.log('File changed, resetting states');
    setIsLoading(true);
    setError('');
  }, [currentIndex, fullPath]);

  // Safety timeout to prevent infinite loading
  useEffect(() => {
    const safetyTimeout = setTimeout(() => {
      if (isLoading) {
        console.log('Loading timeout reached');
        setIsLoading(false);
        setError('Loading timed out. Please check your network connection and try again.');
      }
    }, 15000); // 15 seconds timeout

    return () => clearTimeout(safetyTimeout);
  }, [isLoading]);

  // Handle escape key
  useEffect(() => {
    const handleKeyPress = (e) => {
      if (e.key === 'Escape') {
        onClose();
      }
      if (e.key === 'ArrowLeft') {
        handlePrevious();
      }
      if (e.key === 'ArrowRight') {
        handleNext();
      }
    };

    document.addEventListener('keydown', handleKeyPress);
    return () => document.removeEventListener('keydown', handleKeyPress);
  }, [currentIndex, filesList]);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-75">
      {/* Header */}
      <div className="absolute left-0 right-0 top-0 z-10 flex items-center justify-between bg-white px-4 py-3 shadow-md">
        <div className="flex-1 min-w-0">
          <h3 className="truncate text-lg font-semibold text-gray-800">
            {currentFile.name || path.basename(fullPath) || 'File Preview'}
          </h3>
          {viewableFilesCount > 1 && (
            <p className="text-sm text-gray-500">
              {currentIndex + 1} of {filesList.length} files
            </p>
          )}
        </div>
        <div className="flex items-center space-x-2 ml-4">
          <a 
            href={`/api/files/download?path=${encodeURIComponent(fullPath)}`} 
            download
            className="rounded p-2 text-gray-500 hover:bg-gray-100 transition-colors"
            title="Download"
          >
            <Download size={20} />
          </a>
          <button 
            onClick={onClose}
            className="rounded p-2 text-gray-500 hover:bg-gray-100 transition-colors"
            title="Close (Esc)"
          >
            <X size={20} />
          </button>
        </div>
      </div>
      
      {/* Content */}
      <div className="h-full w-full pt-16 pb-4">
        <div className="relative h-full w-full">
          {renderContent()}
          
          {/* Navigation buttons */}
          {viewableFilesCount > 1 && (
            <>
              <button 
                onClick={handlePrevious}
                disabled={!filesList.slice(0, currentIndex).some(isViewableFile)}
                className="absolute left-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-3 text-gray-600 shadow-lg hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                title="Previous file (←)"
              >
                <ChevronLeft size={24} />
              </button>
              <button 
                onClick={handleNext}
                disabled={!filesList.slice(currentIndex + 1).some(isViewableFile)}
                className="absolute right-4 top-1/2 -translate-y-1/2 rounded-full bg-white p-3 text-gray-600 shadow-lg hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-50 transition-all"
                title="Next file (→)"
              >
                <ChevronRight size={24} />
              </button>
            </>
          )}
        </div>
      </div>
      
      {/* Click outside to close */}
      <div 
        className="absolute inset-0 -z-10" 
        onClick={onClose}
      />
    </div>
  );
}