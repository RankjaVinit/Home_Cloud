// app/files/page.jsx
'use client';

import { useState, useEffect } from "react";
import { ArrowLeft, Upload, RefreshCw, Search, FolderOpen, Plus, List, Grid } from "lucide-react";
import FileItem from "../../components/FileItem";
import UploadModal from "../../components/UploadModal";
import FileViewModal from "../../components/FilePreviewModal";
import ConfirmDialog from "../../components/ConfirmDialog";
import PathBreadcrumb from "../../components/PathBreadcrumb";
import FileGridItem from "../../components/FileGridItem";

export default function Files() {
  const [path, setPath] = useState('/');
  const [filesData, setFilesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid'); // 'grid' or 'list'
  
  // Modals state
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [fileToDelete, setFileToDelete] = useState({ path: '', isDirectory: false });
  const [showCreateFolderModal, setShowCreateFolderModal] = useState(false);
  const [newFolderName, setNewFolderName] = useState('');

  const fetchData = async (currentPath) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`/api/files/view`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ filePath: currentPath }),
      });

      if (!res.ok) {
        throw new Error('Failed to fetch files');
      }

      const data = await res.json();
      // Sort folders first, then files alphabetically
      const sortedFiles = (data.files || []).sort((a, b) => {
        if (a.type === 'folder' && b.type !== 'folder') return -1;
        if (a.type !== 'folder' && b.type === 'folder') return 1;
        return a.name.localeCompare(b.name);
      });
      setFilesData(sortedFiles);
    } catch (err) {
      console.error(err);
      setError('Failed to load files. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData(path);
  }, [path]);

  const handleNavigate = (folderName) => {
    const newPath = path === '/' ? `/${folderName}` : `${path}/${folderName}`;
    setPath(newPath);
  };

  const handleGoBack = () => {
    if (path === '/') return;
    const pathParts = path.split('/').filter(Boolean);
    pathParts.pop();
    const newPath = pathParts.length ? `/${pathParts.join('/')}` : '/';
    setPath(newPath);
  };

  const handleRefresh = () => {
    fetchData(path);
  };

  const handlePathChange = (newPath) => {
    setPath(newPath);
  };

  const handlePreview = (filePath) => {
    console.log('Opening preview for:', filePath);
    console.log('Current path:', path);
    console.log('Available files:', filteredFiles.map(f => ({ name: f.name, type: f.type })));
    setPreviewFile(filePath);
  };

  const handleDeleteClick = (filePath, isDirectory) => {
    setFileToDelete({ path: filePath, isDirectory });
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirm = async () => {
    try {
      const res = await fetch('/api/files/delete', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ 
          filePath: fileToDelete.path, 
          isDirectory: fileToDelete.isDirectory 
        }),
      });

      if (!res.ok) {
        throw new Error('Failed to delete file');
      }

      // Refresh file list
      fetchData(path);
      
    } catch (err) {
      console.error(err);
      setError('Failed to delete file. Please try again.');
    } finally {
      setShowDeleteConfirm(false);
    }
  };

  const handleCreateFolder = async () => {
    if (!newFolderName.trim()) return;
    
    try {
      const folderPath = path === '/' ? `/${newFolderName}` : `${path}/${newFolderName}`;
      
      const res = await fetch('/api/files/createFolder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ folderPath }),
      });

      if (!res.ok) {
        throw new Error('Failed to create folder');
      }

      // Refresh file list
      fetchData(path);
      setNewFolderName('');
      setShowCreateFolderModal(false);
      
    } catch (err) {
      console.error(err);
      setError('Failed to create folder. Please try again.');
    }
  };

  // Filter files based on search term
  const filteredFiles = filesData.filter(file => 
    file.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="flex h-screen flex-col bg-gray-50">
      {/* Top toolbar */}
      <div className="border-b bg-white px-4 py-2 shadow-sm">
        <div className="flex items-center justify-between">
          <h1 className="text-xl font-semibold text-gray-800">Home Cloud</h1>
          <div className="flex items-center space-x-2">
            <button 
              className="rounded-md bg-gray-100 p-2 text-gray-700 hover:bg-gray-200"
              onClick={() => setShowCreateFolderModal(true)}
              title="Create Folder"
            >
              <Plus size={16} />
            </button>
            <button 
              className="rounded-md bg-gray-100 p-2 text-gray-700 hover:bg-gray-200"
              onClick={() => setShowUploadModal(true)}
              title="Upload Files"
            >
              <Upload size={16} />
            </button>
            <button 
              className="rounded-md bg-gray-100 p-2 text-gray-700 hover:bg-gray-200"
              onClick={handleRefresh}
              title="Refresh"
            >
              <RefreshCw size={16} />
            </button>
          </div>
        </div>
      </div>
      
      {/* Navigation bar */}
      <div className="border-b bg-white px-4 py-2">
        <div className="flex items-center justify-between">
          <div className="flex items-center">
            <button 
              onClick={handleGoBack}
              disabled={path === '/'}
              className="mr-2 rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-40"
              title="Go Back"
            >
              <ArrowLeft size={18} />
            </button>
            <PathBreadcrumb path={path} onNavigate={handlePathChange} />
          </div>
          <div className="flex items-center space-x-2">
            <div className="relative">
              <Search className="absolute left-2 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Search..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full rounded-md border border-gray-300 py-1 pl-8 pr-4 text-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              />
            </div>
            <div className="border-l pl-2">
              <button 
                className={`rounded p-1 ${viewMode === 'grid' ? 'bg-gray-100' : ''}`}
                onClick={() => setViewMode('grid')}
                title="Grid View"
              >
                <Grid size={18} className="text-gray-600" />
              </button>
              <button 
                className={`rounded p-1 ${viewMode === 'list' ? 'bg-gray-100' : ''}`}
                onClick={() => setViewMode('list')}
                title="List View"
              >
                <List size={18} className="text-gray-600" />
              </button>
            </div>
          </div>
        </div>
      </div>
      
      {/* Main content */}
      <div className="flex-1 overflow-auto p-4">
        {error && (
          <div className="mb-4 rounded bg-red-50 p-3 text-sm text-red-600">
            {error}
          </div>
        )}

        {loading ? (
          <div className="flex h-40 items-center justify-center">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600"></div>
          </div>
        ) : filteredFiles?.length > 0 ? (
          viewMode === 'grid' ? (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
              {filteredFiles.map((file, index) => (
                <FileGridItem 
                  key={index}
                  file={file}
                  currentPath={path}
                  onNavigate={handleNavigate}
                  onPreview={handlePreview}
                  onDelete={handleDeleteClick}
                />
              ))}
            </div>
          ) : (
            <div className="overflow-hidden rounded-lg border bg-white shadow">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Name
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Size
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Modified
                    </th>
                    <th scope="col" className="px-6 py-3 text-left text-xs font-medium uppercase tracking-wider text-gray-500">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {filteredFiles.map((file, index) => (
                    <FileItem 
                      key={index}
                      file={file}
                      currentPath={path}
                      onNavigate={handleNavigate}
                      onPreview={handlePreview}
                      onDelete={handleDeleteClick}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          )
        ) : (
          <div className="flex h-40 flex-col items-center justify-center text-center">
            <div className="mb-2 rounded-full bg-gray-100 p-3">
              <FolderOpen size={24} className="text-gray-400" />
            </div>
            <p className="text-lg font-medium text-gray-700">No files found</p>
            <p className="text-sm text-gray-500">
              {searchTerm ? 'Try a different search term' : 'This folder is empty'}
            </p>
            {!searchTerm && (
              <div className="mt-4 flex space-x-3">
                <button
                  onClick={() => setShowCreateFolderModal(true)} 
                  className="flex items-center rounded-md bg-gray-100 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-200"
                >
                  <Plus size={16} className="mr-2" />
                  Create Folder
                </button>
                <button
                  onClick={() => setShowUploadModal(true)}
                  className="flex items-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-700"
                >
                  <Upload size={16} className="mr-2" />
                  Upload Files
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Upload Modal */}
      <UploadModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        currentPath={path}
        onUploadComplete={handleRefresh}
      />

      {/* Preview Modal */}
      {previewFile && (
        <FileViewModal
          filePath={previewFile}
          onClose={() => setPreviewFile(null)}
          filesList={filteredFiles} // Make sure to pass filtered files, not just files that aren't folders
          currentDirectory={path}
        />
      )}

      {/* Delete Confirmation Dialog */}
      <ConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteConfirm}
        title="Confirm Delete"
        message={`Are you sure you want to delete ${fileToDelete.path.split('/').pop()}? ${
          fileToDelete.isDirectory ? 'This will delete all files inside this folder.' : ''
        }`}
        confirmText="Delete"
        confirmButtonClass="bg-red-600 hover:bg-red-700"
      />

      {/* Create Folder Modal */}
      <ConfirmDialog
        isOpen={showCreateFolderModal}
        onClose={() => {
          setShowCreateFolderModal(false);
          setNewFolderName('');
        }}
        onConfirm={handleCreateFolder}
        title="Create New Folder"
        message={
          <div className="mt-2">
            <input
              type="text"
              value={newFolderName}
              onChange={(e) => setNewFolderName(e.target.value)}
              placeholder="Folder name"
              className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        }
        confirmText="Create"
        confirmButtonClass="bg-indigo-600 hover:bg-indigo-700"
      />
    </div>
  );
}