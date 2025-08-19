// app/api/files/preview/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

const rootDir = process.env.ROOT_DIR;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');
    
    console.log('Preview API called with path:', filePath);
    console.log('Root directory:', rootDir);
   
    if (!filePath) {
      console.error('No file path provided');
      return NextResponse.json({ error: 'No file path provided' }, { status: 400 });
    }
   
    // Normalize the path and prevent directory traversal
    const normalizedPath = path.normalize(filePath);
    if (normalizedPath.includes('..')) {
      console.error('Invalid path detected:', normalizedPath);
      return NextResponse.json({ error: 'Invalid file path' }, { status: 400 });
    }
    
    const fullPath = path.join(rootDir, normalizedPath);
    console.log('Full file path:', fullPath);
   
    // Check if file exists
    if (!fs.existsSync(fullPath)) {
      console.error('File not found:', fullPath);
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
   
    // Check if path is a file
    const stats = fs.statSync(fullPath);
    if (!stats.isFile()) {
      console.error('Path is not a file:', fullPath);
      return NextResponse.json({ error: 'Path is not a file' }, { status: 400 });
    }
   
    // Get file extension
    const fileExtension = path.extname(fullPath).toLowerCase();
    console.log('File extension:', fileExtension);
    
    // Define supported file types
    const viewableTypes = {
      // Images
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.bmp': 'image/bmp',
      '.svg': 'image/svg+xml',
      
      // Documents
      '.pdf': 'application/pdf',
      '.txt': 'text/plain; charset=utf-8',
      '.md': 'text/markdown; charset=utf-8',
      '.html': 'text/html; charset=utf-8',
      '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8',
      '.json': 'application/json; charset=utf-8',
      
      // Video
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      
      // Audio
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.flac': 'audio/flac',
    };
   
    const contentType = viewableTypes[fileExtension];
    
    if (!contentType) {
      console.error('Unsupported file type:', fileExtension);
      return NextResponse.json({ 
        error: 'File type not supported for preview',
        supportedTypes: Object.keys(viewableTypes)
      }, { status: 415 });
    }
   
    try {
      // Read file with error handling
      const fileBuffer = fs.readFileSync(fullPath);
      console.log(`Successfully read file: ${fullPath}, size: ${stats.size} bytes`);
      
      // Create response with comprehensive headers
      const response = new NextResponse(fileBuffer, {
        status: 200,
        headers: {
          'Content-Type': contentType,
          'Content-Length': stats.size.toString(),
          'Accept-Ranges': 'bytes',
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type',
          'Cache-Control': 'public, max-age=3600', // Cache for 1 hour
          'Content-Disposition': `inline; filename="${path.basename(fullPath)}"`,
          'X-Content-Type-Options': 'nosniff',
          'Last-Modified': stats.mtime.toUTCString(),
          'ETag': `"${stats.size}-${stats.mtime.getTime()}"`,
        },
      });
      
      return response;
      
    } catch (readError) {
      console.error('Error reading file:', readError);
      return NextResponse.json({
        error: 'Failed to read file',
        details: readError.message
      }, { status: 500 });
    }
   
  } catch (error) {
    console.error('Error in preview API:', error);
    return NextResponse.json(
      { 
        error: 'Internal server error', 
        details: process.env.NODE_ENV === 'development' ? error.message : 'Something went wrong'
      },
      { status: 500 }
    );
  }
}

// Handle OPTIONS request for CORS
export async function OPTIONS(request) {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Access-Control-Max-Age': '86400',
    },
  });
}

// Handle HEAD request for file info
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
      '.svg': 'image/svg+xml', '.pdf': 'application/pdf',
      '.txt': 'text/plain; charset=utf-8', '.md': 'text/markdown; charset=utf-8',
      '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
      '.js': 'application/javascript; charset=utf-8', '.json': 'application/json; charset=utf-8',
      '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
      '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.ogg': 'audio/ogg', '.flac': 'audio/flac',
    };
   
    const contentType = viewableTypes[fileExtension];
    
    if (!contentType) {
      return new NextResponse(null, { status: 415 });
    }
    
    return new NextResponse(null, {
      status: 200,
      headers: {
        'Content-Type': contentType,
        'Content-Length': stats.size.toString(),
        'Last-Modified': stats.mtime.toUTCString(),
        'ETag': `"${stats.size}-${stats.mtime.getTime()}"`,
        'Accept-Ranges': 'bytes',
        'Access-Control-Allow-Origin': '*',
      },
    });
   
  } catch (error) {
    console.error('Error in HEAD request:', error);
    return new NextResponse(null, { status: 500 });
  }
}