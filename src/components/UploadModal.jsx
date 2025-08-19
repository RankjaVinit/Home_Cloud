// components/UploadModal.jsx
'use client';
import { useRef, useState } from "react";
import { Upload, X, File, CheckCircle, AlertCircle } from "lucide-react";

const CHUNK_SIZE = 5 * 1024 * 1024; // 5MB chunks

export default function UploadModal({ 
  isOpen, 
  onClose, 
  currentPath, 
  onUploadComplete 
}) {
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState({});
  const [uploadStatus, setUploadStatus] = useState({});
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    if (e.target.files.length > 0) {
      const newFiles = Array.from(e.target.files);
      setSelectedFiles(prev => [...prev, ...newFiles]);
    }
  };

  const handleUploadClick = () => {
    fileInputRef.current.click();
  };

  const handleRemoveFile = (fileName) => {
    setSelectedFiles(prev => prev.filter(file => file.name !== fileName));
    setUploadProgress(prev => {
      const newProgress = { ...prev };
      delete newProgress[fileName];
      return newProgress;
    });
    setUploadStatus(prev => {
      const newStatus = { ...prev };
      delete newStatus[fileName];
      return newStatus;
    });
  };

  const uploadFileInChunks = async (file) => {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    let uploadedBytes = 0;
    
    setUploadProgress(prev => ({ ...prev, [file.name]: 0 }));
    setUploadStatus(prev => ({ ...prev, [file.name]: 'uploading' }));

    try {
      // Initialize upload session
      const initResponse = await fetch('/api/files/upload/init', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: file.name,
          fileSize: file.size,
          totalChunks,
          path: currentPath
        })
      });

      if (!initResponse.ok) {
        throw new Error('Failed to initialize upload');
      }

      const { uploadId } = await initResponse.json();

      // Upload chunks
      for (let chunkIndex = 0; chunkIndex < totalChunks; chunkIndex++) {
        const start = chunkIndex * CHUNK_SIZE;
        const end = Math.min(start + CHUNK_SIZE, file.size);
        const chunk = file.slice(start, end);

        const formData = new FormData();
        formData.append('chunk', chunk);
        formData.append('uploadId', uploadId);
        formData.append('chunkIndex', chunkIndex);
        formData.append('totalChunks', totalChunks);

        const chunkResponse = await fetch('/api/files/upload/chunk', {
          method: 'POST',
          body: formData
        });

        if (!chunkResponse.ok) {
          throw new Error(`Failed to upload chunk ${chunkIndex + 1}`);
        }

        uploadedBytes += chunk.size;
        const progress = Math.round((uploadedBytes / file.size) * 100);
        setUploadProgress(prev => ({ ...prev, [file.name]: progress }));
      }

      // Finalize upload
      const finalizeResponse = await fetch('/api/files/upload/finalize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uploadId })
      });

      if (!finalizeResponse.ok) {
        throw new Error('Failed to finalize upload');
      }

      setUploadStatus(prev => ({ ...prev, [file.name]: 'completed' }));
      
      if (onUploadComplete) {
        onUploadComplete();
      }

    } catch (error) {
      console.error('Upload error:', error);
      setUploadStatus(prev => ({ ...prev, [file.name]: 'error' }));
    }
  };

  const uploadFile = async (file) => {
    // Use chunked upload for files larger than 100MB
    if (file.size > 100 * 1024 * 1024) {
      return uploadFileInChunks(file);
    }

    // Use regular upload for smaller files
    const formData = new FormData();
    formData.append('file', file);
    formData.append('path', currentPath);
    
    setUploadProgress(prev => ({ ...prev, [file.name]: 0 }));
    setUploadStatus(prev => ({ ...prev, [file.name]: 'uploading' }));
    
    try {
      const xhr = new XMLHttpRequest();
      
      xhr.upload.addEventListener('progress', (event) => {
        if (event.lengthComputable) {
          const percentComplete = Math.round((event.loaded / event.total) * 100);
          setUploadProgress(prev => ({ ...prev, [file.name]: percentComplete }));
        }
      });
      
      xhr.addEventListener('load', () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          setUploadStatus(prev => ({ ...prev, [file.name]: 'completed' }));
          if (onUploadComplete) {
            onUploadComplete();
          }
        } else {
          setUploadStatus(prev => ({ ...prev, [file.name]: 'error' }));
        }
      });
      
      xhr.addEventListener('error', () => {
        setUploadStatus(prev => ({ ...prev, [file.name]: 'error' }));
      });
      
      xhr.open('POST', '/api/files/upload');
      xhr.send(formData);
    } catch (err) {
      console.error(err);
      setUploadStatus(prev => ({ ...prev, [file.name]: 'error' }));
    }
  };

  const handleUploadAll = () => {
    selectedFiles.forEach(file => {
      if (!uploadStatus[file.name] || uploadStatus[file.name] === 'error') {
        uploadFile(file);
      }
    });
  };
  
  const handleClose = () => {
    const uploadsInProgress = Object.values(uploadStatus).some(status => status === 'uploading');
    if (!uploadsInProgress) {
      onClose();
      setSelectedFiles([]);
      setUploadProgress({});
      setUploadStatus({});
    }
  };

  const getStatusIcon = (status) => {
    switch(status) {
      case 'completed':
        return <CheckCircle size={16} className="text-green-500" />;
      case 'error':
        return <AlertCircle size={16} className="text-red-500" />;
      default:
        return null;
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 Bytes';
    
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50">
      <div className="w-full max-w-md rounded-lg bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-800">Upload Files</h3>
          <button 
            onClick={handleClose}
            className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
            disabled={Object.values(uploadStatus).some(status => status === 'uploading')}
          >
            <X size={20} />
          </button>
        </div>
        
        <div className="mb-6">
          <p className="mb-2 text-sm text-gray-600">
            Current directory: <span className="font-medium">{currentPath || '/'}</span>
          </p>
          <p className="mb-2 text-xs text-yellow-600">
            Files &gt; 100MB will be uploaded in chunks for better reliability
          </p>
          
          <div 
            onClick={handleUploadClick}
            className="flex cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed border-gray-300 bg-gray-50 p-6 hover:bg-gray-100"
            onDragOver={(e) => {
              e.preventDefault();
              e.stopPropagation();
            }}
            onDrop={(e) => {
              e.preventDefault();
              e.stopPropagation();
              
              if (e.dataTransfer.files?.length > 0) {
                const newFiles = Array.from(e.dataTransfer.files);
                setSelectedFiles(prev => [...prev, ...newFiles]);
              }
            }}
          >
            <Upload size={32} className="mb-2 text-gray-400" />
            <p className="mb-1 text-sm font-medium text-gray-700">Click to select files</p>
            <p className="text-xs text-gray-500">or drag and drop files here</p>
            <p className="text-xs text-gray-400 mt-1">Supports files up to 10GB</p>
          </div>
        </div>
        
        {selectedFiles.length > 0 && (
          <div className="mb-4">
            <div className="mb-2 flex items-center justify-between">
              <h4 className="font-medium text-gray-700">Selected Files ({selectedFiles.length})</h4>
              <button 
                onClick={handleUploadAll}
                className="rounded bg-indigo-600 px-3 py-1 text-sm font-medium text-white hover:bg-indigo-700 disabled:bg-gray-400"
                disabled={Object.values(uploadStatus).some(status => status === 'uploading') || selectedFiles.length === 0}
              >
                Upload All
              </button>
            </div>
            
            <div className="max-h-60 overflow-y-auto rounded border border-gray-200">
              {selectedFiles.map((file, index) => (
                <div key={index} className="border-b border-gray-200 p-3 last:border-b-0">
                  <div className="flex items-center justify-between mb-1">
                    <div className="flex items-center">
                      <File size={16} className="mr-2 text-gray-500" />
                      <p className="mr-2 truncate text-sm font-medium text-gray-700" style={{maxWidth: '180px'}}>
                        {file.name}
                      </p>
                      {file.size > 100 * 1024 * 1024 && (
                        <span className="text-xs bg-yellow-100 text-yellow-800 px-1 rounded mr-1">
                          CHUNKED
                        </span>
                      )}
                      {getStatusIcon(uploadStatus[file.name])}
                    </div>
                    {(!uploadStatus[file.name] || uploadStatus[file.name] !== 'uploading') && (
                      <button 
                        onClick={() => handleRemoveFile(file.name)}
                        className="rounded p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                  
                  <div className="h-2 w-full overflow-hidden rounded-full bg-gray-200">
                    <div 
                      className={`h-full rounded-full transition-all ${
                        uploadStatus[file.name] === 'completed' 
                          ? 'bg-green-500' 
                          : uploadStatus[file.name] === 'error' 
                            ? 'bg-red-500' 
                            : 'bg-indigo-500'
                      }`}
                      style={{ width: `${uploadProgress[file.name] || 0}%` }}
                    ></div>
                  </div>
                  
                  <div className="mt-1 flex justify-between text-xs">
                    <span className="text-gray-500">{formatSize(file.size)}</span>
                    <span className="font-medium">
                      {uploadStatus[file.name] === 'completed' 
                        ? 'Completed' 
                        : uploadStatus[file.name] === 'error' 
                          ? 'Failed' 
                          : uploadStatus[file.name] === 'uploading' 
                            ? `${uploadProgress[file.name] || 0}%` 
                            : 'Ready to upload'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        <div className="flex justify-end">
          <button 
            onClick={handleClose}
            disabled={Object.values(uploadStatus).some(status => status === 'uploading')}
            className="rounded bg-gray-200 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-300 disabled:opacity-50"
          >
            {Object.values(uploadStatus).some(status => status === 'uploading') ? 'Uploading...' : 'Close'}
          </button>
        </div>
      </div>
      
      <input 
        type="file" 
        ref={fileInputRef}
        className="hidden"
        onChange={handleFileSelect}
        multiple
      />
    </div>
  );
}