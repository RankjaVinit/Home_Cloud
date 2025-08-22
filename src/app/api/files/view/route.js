// app/api/files/view/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

const rootDir = process.env.ROOT_DIR || process.cwd();


// Handle OPTIONS request for CORS preflight
export async function OPTIONS(request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Range, Content-Type, Authorization',
      'Access-Control-Max-Age': '86400',
    },
  });
}

// Handle HEAD request for file metadata
export async function HEAD(request) {
  try {
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');
   
    if (!filePath) {
      return new NextResponse(null, { status: 400 });
    }
   
    const normalizedPath = path.normalize(filePath);
    if (normalizedPath.includes('..')) {
      return new NextResponse(null, { status: 400 });
    }
    
    const fullPath = path.join(rootDir, normalizedPath);
   
    if (!fs.existsSync(fullPath)) {
      return new NextResponse(null, { status: 404 });
    }
   
    const stats = fs.statSync(fullPath);
    if (!stats.isFile()) {
      return new NextResponse(null, { status: 400 });
    }
   
    const fileExtension = path.extname(fullPath).toLowerCase();
    const viewableTypes = {
      '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
      '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp',
      '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.tiff': 'image/tiff',
      '.tif': 'image/tiff',
      '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
      '.avi': 'video/x-msvideo', '.mkv': 'video/x-matroska', '.wmv': 'video/x-ms-wmv',
      '.flv': 'video/x-flv', '.m4v': 'video/x-m4v'
    };
   
    const contentType = viewableTypes[fileExtension];
    
    if (!contentType) {
      return new NextResponse(null, { status: 415 });
    }
    
    const headers = {
      'Content-Type': contentType,
      'Content-Length': stats.size.toString(),
      'Last-Modified': stats.mtime.toUTCString(),
      'ETag': `"${stats.size}-${stats.mtime.getTime()}"`,
      'Accept-Ranges': 'bytes',
      'Access-Control-Allow-Origin': '*',
      'Cache-Control': contentType.startsWith('video/') 
        ? 'public, max-age=31536000' 
        : 'public, max-age=86400',
    };
    
    return new NextResponse(null, {
      status: 200,
      headers,
    });
   
  } catch (error) {
    console.error('Error in HEAD request:', error);
    return new NextResponse(null, { status: 500 });
  }
}

// Keep the original POST method for directory listing
export async function POST(request) {
    try {
        const { filePath } = await request.json();
        console.log('Requested directory path:', filePath);

        const dirPath = path.join(rootDir, filePath);
        
        if (!fs.existsSync(dirPath)) {
            return NextResponse.json({ 
                files: [],
                error: 'Directory not found',
                status: 404 
            });
        }
        
        const pathStat = fs.statSync(dirPath);
        if (!pathStat.isDirectory()) {
            return NextResponse.json({ 
                files: [],
                error: 'Path is not a directory',
                status: 400 
            });
        }

        const files = fs.readdirSync(dirPath).map(file => {
            const fullPath = path.join(dirPath, file);
            const stat = fs.statSync(fullPath);
            
            return {
                name: file,
                type: stat.isDirectory() ? 'folder' : 'file',
                size: stat.size,
                modified: stat.mtime,
                created: stat.birthtime,
            };
        });
        
        files.sort((a, b) => {
            if (a.type === 'folder' && b.type !== 'folder') return -1;
            if (a.type !== 'folder' && b.type === 'folder') return 1;
            return a.name.localeCompare(b.name);
        });

        return NextResponse.json({ 
            files: files, 
            currentPath: filePath,
            status: 200 
        });
        
    } catch (error) {
        console.error('Error reading directory:', error);
        return NextResponse.json({ 
            files: [],
            error: error.message,
            status: 500 
        });
    }
}