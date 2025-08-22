// app/api/files/preview/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

const rootDir = process.env.ROOT_DIR || process.cwd();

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
    
    // Define supported file types - Images and Videos only
    const viewableTypes = {
      // Images
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.bmp': 'image/bmp',
      '.svg': 'image/svg+xml',
      '.ico': 'image/x-icon',
      '.tiff': 'image/tiff',
      '.tif': 'image/tiff',
      
      // Videos
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      '.mkv': 'video/x-matroska',
      '.avi': 'video/x-msvideo',
      '.wmv': 'video/x-ms-wmv',
      '.flv': 'video/x-flv',
      '.m4v': 'video/x-m4v',
    };
   
    const contentType = viewableTypes[fileExtension];
    
    if (!contentType) {
      console.error('Unsupported file type:', fileExtension);
      return NextResponse.json({ 
        error: 'File type not supported for preview',
        fileType: fileExtension,
        supportedTypes: Object.keys(viewableTypes)
      }, { status: 415 });
    }
   
    try {
      const fileSize = stats.size;
      
      // Handle range requests for video streaming (important for large video files)
      const range = request.headers.get('range');
      
      if (range && contentType.startsWith('video/')) {
        console.log('Handling video range request:', range);
        
        const parts = range.replace(/bytes=/, "").split("-");
        const start = parseInt(parts[0], 10);
        const end = parts[1] ? parseInt(parts[1], 10) : fileSize - 1;
        const chunksize = (end - start) + 1;
        
        if (start >= fileSize || end >= fileSize || start > end) {
          return new NextResponse(null, {
            status: 416,
            headers: {
              'Content-Range': `bytes */${fileSize}`,
              'Access-Control-Allow-Origin': '*',
            },
          });
        }
        
        const fileStream = fs.createReadStream(fullPath, { start, end });
        
        return new NextResponse(fileStream, {
          status: 206,
          headers: {
            'Content-Range': `bytes ${start}-${end}/${fileSize}`,
            'Accept-Ranges': 'bytes',
            'Content-Length': chunksize.toString(),
            'Content-Type': contentType,
            'Cache-Control': 'public, max-age=31536000', // Cache videos for 1 year
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
            'Access-Control-Allow-Headers': 'Range, Content-Type',
          },
        });
      }
      
      // For images and non-range video requests, read entire file
      const fileBuffer = fs.readFileSync(fullPath);
      console.log(`Successfully read file: ${fullPath}, size: ${fileSize} bytes`);
      
      // Create response headers
      const headers = {
        'Content-Type': contentType,
        'Content-Length': fileSize.toString(),
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, HEAD, OPTIONS',
        'Access-Control-Allow-Headers': 'Range, Content-Type',
        'Content-Disposition': `inline; filename="${path.basename(fullPath)}"`,
        'X-Content-Type-Options': 'nosniff',
        'Last-Modified': stats.mtime.toUTCString(),
        'ETag': `"${fileSize}-${stats.mtime.getTime()}"`,
      };
      
      // Set cache headers based on content type
      if (contentType.startsWith('image/')) {
        headers['Cache-Control'] = 'public, max-age=86400'; // Cache images for 1 day
      } else if (contentType.startsWith('video/')) {
        headers['Accept-Ranges'] = 'bytes'; // Enable range requests for videos
        headers['Cache-Control'] = 'public, max-age=31536000'; // Cache videos for 1 year
      } else {
        headers['Cache-Control'] = 'public, max-age=3600'; // Default 1 hour
      }
      
      return new NextResponse(fileBuffer, {
        status: 200,
        headers,
      });
      
    } catch (readError) {
      console.error('Error reading file:', readError);
      return NextResponse.json({
        error: 'Failed to read file',
        details: process.env.NODE_ENV === 'development' ? readError.message : 'File read error'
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
      'Access-Control-Allow-Headers': 'Range, Content-Type, Authorization',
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
    
    // Only support images and videos
    const viewableTypes = {
      '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg', '.png': 'image/png',
      '.gif': 'image/gif', '.webp': 'image/webp', '.bmp': 'image/bmp',
      '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.tiff': 'image/tiff',
      '.tif': 'image/tiff',
      '.mp4': 'video/mp4', '.webm': 'video/webm', '.mov': 'video/quicktime',
      '.mkv': 'video/x-matroska', '.avi': 'video/x-msvideo', '.wmv': 'video/x-ms-wmv',
      '.flv': 'video/x-flv', '.m4v': 'video/x-m4v',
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
      'Access-Control-Allow-Origin': '*',
    };
    
    // Add Accept-Ranges for videos to enable seeking
    if (contentType.startsWith('video/')) {
      headers['Accept-Ranges'] = 'bytes';
      headers['Cache-Control'] = 'public, max-age=31536000';
    } else {
      headers['Cache-Control'] = 'public, max-age=86400';
    }
    
    return new NextResponse(null, {
      status: 200,
      headers,
    });
   
  } catch (error) {
    console.error('Error in HEAD request:', error);
    return new NextResponse(null, { status: 500 });
  }
}