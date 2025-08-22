// components/FileGridItem.jsx
'use client';
import { useState } from 'react';
import { Download, Trash2, Eye, MoreHorizontal } from 'lucide-react';
import FileIcon from './FileIcon';

export default function FileGridItem({ 
  file, 
  currentPath, 
  onNavigate, 
  onPreview,
  onDelete 
}) {
  const [showActions, setShowActions] = useState(false);
  
  const handleNavigate = () => {
    if (file.type === 'folder') {
      onNavigate(file.name);
    } else {
      // Preview files on click in grid view
      const fullPath = currentPath === '/' 
        ? `/${file.name}` 
        : `${currentPath}/${file.name}`;
      onPreview(fullPath);
    }
  };
  
  const handlePreview = (e) => {
    e.stopPropagation();
    
    if (file.type !== 'folder') {
      const fullPath = currentPath === '/' 
        ? `/${file.name}` 
        : `${currentPath}/${file.name}`;
      onPreview(fullPath);
    }
  };
  
  const handleDelete = (e) => {
    e.stopPropagation();
    
    const fullPath = currentPath === '/' 
      ? `/${file.name}` 
      : `${currentPath}/${file.name}`;
    onDelete(fullPath, file.type === 'folder');
  };
  
  const handleDownload = (e) => {
    e.stopPropagation();
    
    if (file.type !== 'folder') {
      const fullPath = currentPath === '/' 
        ? `/${file.name}` 
        : `${currentPath}/${file.name}`;
      // Use direct download link to avoid preview
      const downloadUrl = `/api/files/download?path=${encodeURIComponent(fullPath)}&download=true`;
      window.open(downloadUrl, '_blank');
    }
  };
  
  // Check if file is image
  const fileExtension = file.name ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase() : '';
  const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp'].includes(fileExtension);
  
  // Generate thumbnail URL for images
  const thumbnailUrl = isImage 
    ? `/api/files/preview?path=${encodeURIComponent(
        currentPath === '/' ? `/${file.name}` : `${currentPath}/${file.name}`
      )}` 
    : null;
  
  // Check if file is previewable
  const isPreviewable = [
    '.jpg', '.jpeg', '.png', '.gif', '.svg', '.bmp', '.webp', '.ico', '.tiff', '.tif',
    '.mp4', '.webm', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.m4v',
    '.mp3', '.wav', '.pdf', '.txt', '.md'
  ].includes(fileExtension);
  
  return (
    <div 
      className="group relative flex cursor-pointer flex-col items-center rounded-lg border bg-white p-3 shadow-sm transition-all hover:shadow-md"
      onClick={handleNavigate}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Icon or Thumbnail */}
      <div className="flex h-28 w-full items-center justify-center p-2">
        {isImage && thumbnailUrl ? (
          <img 
            src={thumbnailUrl} 
            alt={file.name} 
            className="max-h-full max-w-full object-contain"
            onError={(e) => {
              // Fallback to icon if image fails to load
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'block';
            }}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <FileIcon type={file.type} extension={fileExtension} />
          </div>
        )}
      </div>
      
      {/* File name */}
      <div className="mt-2 w-full text-center">
        <p className="truncate text-sm font-medium text-gray-700" title={file.name}>
          {file.name}
        </p>
        <p className="text-xs text-gray-500">
          {file.type !== 'folder' ? formatSize(file.size) : 'Folder'}
        </p>
      </div>
      
      {/* Action buttons */}
      <div 
        className={`absolute right-2 top-2 flex space-x-1 rounded-md bg-white p-1 shadow transition-opacity ${
          showActions ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
        }`}
      >
        {file.type !== 'folder' && isPreviewable && (
          <button 
            className="rounded p-1 text-indigo-500 hover:bg-indigo-50"
            onClick={handlePreview}
            title="Preview"
          >
            <Eye size={16} />
          </button>
        )}
        {file.type !== 'folder' && (
          <button 
            className="rounded p-1 text-gray-500 hover:bg-gray-100"
            onClick={handleDownload}
            title="Download"
          >
            <Download size={16} />
          </button>
        )}
        <button 
          className="rounded p-1 text-red-400 hover:bg-red-50"
          onClick={handleDelete}
          title="Delete"
        >
          <Trash2 size={16} />
        </button>
      </div>
    </div>
  );
}

// Helper function to format file size
function formatSize(bytes) {
  if (!bytes) return '0 Bytes';
  
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB', 'TB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}