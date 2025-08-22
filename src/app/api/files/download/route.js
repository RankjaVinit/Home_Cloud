// app/api/files/download/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

const rootDir = process.env.ROOT_DIR;

export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const filePath = searchParams.get('path');
    const download = searchParams.get('download') === 'true';
    
    if (!filePath) {
      return NextResponse.json({ error: 'No file path provided' }, { status: 400 });
    }
    
    const fullPath = path.join(rootDir, filePath);
    
    // Check if file exists
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json({ error: 'File not found' }, { status: 404 });
    }
    
    // Check if path is a file
    const stats = fs.statSync(fullPath);
    if (!stats.isFile()) {
      return NextResponse.json({ error: 'Path is not a file' }, { status: 400 });
    }
    
    // Get file name and extension
    const fileName = path.basename(fullPath);
    const fileExtension = path.extname(fullPath).toLowerCase();
    
    // Set content type based on file extension
    let contentType = 'application/octet-stream';
    
    // Common MIME types
    const mimeTypes = {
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
      '.pdf': 'application/pdf',
      '.txt': 'text/plain',
      '.html': 'text/html',
      '.css': 'text/css',
      '.js': 'application/javascript',
      '.json': 'application/json',
      '.mp4': 'video/mp4',
      '.webm': 'video/webm',
      '.mov': 'video/quicktime',
      '.mkv': 'video/x-matroska',
      '.avi': 'video/x-msvideo',
      '.wmv': 'video/x-ms-wmv',
      '.flv': 'video/x-flv',
      '.m4v': 'video/x-m4v',
      '.mp3': 'audio/mpeg',
      '.wav': 'audio/wav',
      '.ogg': 'audio/ogg',
      '.flac': 'audio/flac',
    };
    
    if (mimeTypes[fileExtension]) {
      contentType = mimeTypes[fileExtension];
    }
    
    // Handle Range requests for video streaming
    const range = request.headers.get('range');
    
    if (range && !download) {
      // Parse range header (e.g., "bytes=0-1023")
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
      const chunkSize = (end - start) + 1;
      
      // Create read stream for the range
      const fileStream = fs.createReadStream(fullPath, { start, end });
      
      // Convert to Web Stream
      const webStream = new ReadableStream({
        start(controller) {
          fileStream.on('data', (chunk) => {
            controller.enqueue(new Uint8Array(chunk));
          });
          
          fileStream.on('end', () => {
            controller.close();
          });
          
          fileStream.on('error', (error) => {
            controller.error(error);
          });
        }
      });
      
      return new NextResponse(webStream, {
        status: 206,
        headers: {
          'Content-Range': `bytes ${start}-${end}/${stats.size}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize.toString(),
          'Content-Type': contentType,
          'Access-Control-Allow-Origin': '*',
        },
      });
    }
    
    // For full file download or streaming
    const fileStream = fs.createReadStream(fullPath);
    
    // Convert Node.js stream to Web Stream
    const webStream = new ReadableStream({
      start(controller) {
        fileStream.on('data', (chunk) => {
          controller.enqueue(new Uint8Array(chunk));
        });
        
        fileStream.on('end', () => {
          controller.close();
        });
        
        fileStream.on('error', (error) => {
          controller.error(error);
        });
      }
    });
    
    // Log file download details
    console.log(`Serving ${download ? 'download' : 'stream'} for file: ${fullPath}`);
    console.log(`File size: ${stats.size} bytes, Content-Type: ${contentType}`);
    
    // Create response headers
    const headers = {
      'Content-Type': contentType,
      'Content-Length': stats.size.toString(),
      'Access-Control-Allow-Origin': '*',
      'Accept-Ranges': 'bytes',
    };
    
    // Add download header if requested
    if (download) {
      headers['Content-Disposition'] = `attachment; filename="${fileName}"`;
    }
    
    return new NextResponse(webStream, {
      status: 200,
      headers,
    });
    
  } catch (error) {
    console.error('Error serving file:', error);
    return NextResponse.json(
      { error: 'Failed to serve file', details: error.message },
      { status: 500 }
    );
  }
}

// Configure Next.js to handle large responses
export const config = {
  api: {
    bodyParser: false,
    responseLimit: false,
  },
  // Increase timeout for large file transfers
  maxDuration: 300, // 5 minutes
};