// components/FileItem.jsx
'use client';
import { Download, Trash2, Eye } from 'lucide-react';
import FileIcon from './FileIcon';

export default function FileItem({ 
  file, 
  currentPath, 
  onNavigate, 
  onPreview,
  onDelete 
}) {
  const handleNavigate = () => {
    if (file.type === 'folder') {
      onNavigate(file.name);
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
      // Open in new tab to trigger download
      window.open(downloadUrl, '_blank');
    }
  };
  
  // Check if file is image or video (for preview icon)
  const fileExtension = file.name ? file.name.substring(file.name.lastIndexOf('.')).toLowerCase() : '';
  const isPreviewable = [
    '.jpg', '.jpeg', '.png', '.gif', '.svg', '.bmp', '.webp', '.ico', '.tiff', '.tif',
    '.mp4', '.webm', '.mov', '.avi', '.mkv', '.wmv', '.flv', '.m4v',
    '.mp3', '.wav', '.pdf', '.txt', '.md'
  ].includes(fileExtension);
  
  return (
    <tr 
      className={`hover:bg-gray-50 ${file.type === 'folder' ? 'cursor-pointer' : ''}`}
      onClick={file.type === 'folder' ? handleNavigate : undefined}
    >
      <td className="whitespace-nowrap px-6 py-4">
        <div className="flex items-center">
          <div className="mr-3">
            <FileIcon type={file.type} extension={fileExtension} />
          </div>
          <div className={`font-medium ${file.type === 'folder' ? 'text-indigo-600' : 'text-gray-700'}`}>
            {file.name}
          </div>
        </div>
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
        {file.type === 'folder' ? '--' : formatSize(file.size)}
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-sm text-gray-500">
        {file.modified ? new Date(file.modified).toLocaleDateString() : '--'}
      </td>
      <td className="whitespace-nowrap px-6 py-4 text-right text-sm">
        <div className="flex space-x-2">
          {file.type !== 'folder' && isPreviewable && (
            <button 
              className="rounded-md p-1 text-indigo-500 hover:bg-indigo-50"
              onClick={handlePreview}
              title="Preview"
            >
              <Eye size={16} />
            </button>
          )}
          {file.type !== 'folder' && (
            <button 
              className="rounded-md p-1 text-gray-500 hover:bg-gray-100"
              onClick={handleDownload}
              title="Download"
            >
              <Download size={16} />
            </button>
          )}
          <button 
            className="rounded-md p-1 text-red-400 hover:bg-red-50"
            onClick={handleDelete}
            title="Delete"
          >
            <Trash2 size={16} />
          </button>
        </div>
      </td>
    </tr>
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