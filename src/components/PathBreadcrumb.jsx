// components/PathBreadcrumb.jsx
'use client';
import { Home, ChevronRight } from 'lucide-react';

export default function PathBreadcrumb({ path, onNavigate }) {
  const segments = path === '/' ? [] : path.split('/').filter(Boolean);
  
  const handleSegmentClick = (index) => {
    if (index === -1) {
      // Navigate to root
      onNavigate('/');
    } else {
      // Navigate to specific path
      const newPath = '/' + segments.slice(0, index + 1).join('/');
      onNavigate(newPath);
    }
  };
  
  return (
    <div className="flex items-center overflow-x-auto whitespace-nowrap">
      <button
        onClick={() => handleSegmentClick(-1)}
        className="flex items-center text-indigo-600 hover:text-indigo-800"
      >
        <Home size={18} />
      </button>
      
      {segments.map((segment, index) => (
        <div key={index} className="flex items-center">
          <ChevronRight size={16} className="mx-1 text-gray-400" />
          <button
            onClick={() => handleSegmentClick(index)}
            className={`truncate px-1 py-0.5 rounded hover:bg-indigo-50 ${
              index === segments.length - 1 
                ? 'font-medium text-gray-700' 
                : 'text-gray-500'
            }`}
          >
            {segment}
          </button>
        </div>
      ))}
    </div>
  );
}