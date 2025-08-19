// components/FileIcon.jsx
'use client';
import {
  FileText, FolderOpen, Image, Music, Video,
  FileCode, File, Archive
} from "lucide-react";

export default function FileIcon({ type, extension }) {
  // For folders
  if (type === 'folder') {
    return <FolderOpen size={24} className="text-indigo-500" />;
  }
  
  // For files, based on extension
  const ext = extension ? extension.toLowerCase() : '';
  
  // Images
  if (['.jpg', '.jpeg', '.png', '.gif', '.svg', '.webp'].includes(ext)) {
    return <Image size={24} className="text-green-500" />;
  }
  
  // Videos
  if (['.mp4', '.mkv', '.avi', '.webm', '.mov'].includes(ext)) {
    return <Video size={24} className="text-blue-500" />;
  }
  
  // Audio
  if (['.mp3', '.wav', '.ogg', '.flac'].includes(ext)) {
    return <Music size={24} className="text-purple-500" />;
  }
  
  // Code files
  if (['.js', '.jsx', '.ts', '.tsx', '.html', '.css', '.py', '.java', '.php', '.c', '.cpp'].includes(ext)) {
    return <FileCode size={24} className="text-yellow-500" />;
  }
  
  // PDF files (using FileText instead of FilePdf)
  if (ext === '.pdf') {
    return <FileText size={24} className="text-red-500" />;
  }
  
  // Archives
  if (['.zip', '.rar', '.7z', '.tar', '.gz'].includes(ext)) {
    return <Archive size={24} className="text-amber-500" />;
  }
  
  // Default file icon
  return <File size={24} className="text-gray-500" />;
}