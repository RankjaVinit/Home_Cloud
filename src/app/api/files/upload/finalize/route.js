// app/api/files/upload/finalize/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { unlink, rmdir, stat } from 'fs/promises';
import { pipeline } from 'stream/promises';
import { getSessionManager } from '@/utils/uploadSessionManager';

export async function POST(request) {
  let finalFilePath = null;
  let session = null;
  let uploadId = null;
  
  try {
    const body = await request.json();
    uploadId = body.uploadId;
    
    const sessionManager = getSessionManager();
    
    if (!sessionManager.hasSession(uploadId)) {
      console.error(`Finalize failed: Session ${uploadId} not found`);
      
      // Debug: Log all available sessions
      const stats = sessionManager.getStats();
      console.log('Available sessions:', stats.sessions.map(s => s.id));
      
      return NextResponse.json(
        { error: 'Upload session not found' },
        { status: 404 }
      );
    }
    
    session = sessionManager.getSession(uploadId);
    finalFilePath = path.join(session.targetDir, session.fileName);
    
    console.log(`Starting finalize for ${session.fileName}, chunks: ${session.receivedChunks.size}/${session.totalChunks}`);
    
    // Verify all chunks exist before starting
    const missingChunks = [];
    for (let i = 0; i < session.totalChunks; i++) {
      const chunkPath = path.join(session.tempDir, `chunk_${i}`);
      if (!fs.existsSync(chunkPath)) {
        missingChunks.push(i);
      }
    }
    
    if (missingChunks.length > 0) {
      throw new Error(`Missing chunks: ${missingChunks.join(', ')}`);
    }
    
    // Create write stream for final file
    const writeStream = fs.createWriteStream(finalFilePath);
    
    // Stream each chunk to the final file
    for (let i = 0; i < session.totalChunks; i++) {
      const chunkPath = path.join(session.tempDir, `chunk_${i}`);
      const readStream = fs.createReadStream(chunkPath);
      
      // Use pipeline to stream chunk data safely
      await pipeline(readStream, writeStream, { end: false });
    }
    
    // Close the write stream
    writeStream.end();
    
    // Wait for write stream to finish
    await new Promise((resolve, reject) => {
      writeStream.on('finish', resolve);
      writeStream.on('error', reject);
    });
    
    // Verify file was created successfully
    const finalStats = await stat(finalFilePath);
    console.log(`File assembled successfully: ${session.fileName} (${finalStats.size} bytes)`);
    
    // Clean up temporary files
    const cleanupPromises = [];
    for (let i = 0; i < session.totalChunks; i++) {
      const chunkPath = path.join(session.tempDir, `chunk_${i}`);
      cleanupPromises.push(
        unlink(chunkPath).catch(err => {
          console.warn(`Failed to delete chunk ${i}:`, err.message);
        })
      );
    }
    
    // Wait for all chunks to be deleted
    await Promise.all(cleanupPromises);
    
    // Remove temporary directory
    try {
      await rmdir(session.tempDir);
      // Try to remove .temp directory if it's empty
      const tempParent = path.dirname(session.tempDir);
      if (path.basename(tempParent) === '.temp') {
        await rmdir(tempParent).catch(() => {
          // Directory not empty, ignore
        });
      }
    } catch (e) {
      console.warn('Failed to remove temp directory:', e.message);
    }
    
    // Clean up session
    sessionManager.deleteSession(uploadId);
    
    return NextResponse.json({
      success: true,
      message: 'File assembled successfully',
      file: {
        name: session.fileName,
        size: finalStats.size,
        path: session.uploadPath,
        modified: finalStats.mtime
      }
    });
    
  } catch (error) {
    console.error('Error finalizing upload:', error);
    
    // Clean up partial file on error
    if (finalFilePath && fs.existsSync(finalFilePath)) {
      try {
        await unlink(finalFilePath);
        console.log('Cleaned up partial file:', finalFilePath);
      } catch (cleanupError) {
        console.warn('Failed to cleanup partial file:', cleanupError.message);
      }
    }
    
    // Clean up session on error
    if (uploadId) {
      const sessionManager = getSessionManager();
      sessionManager.deleteSession(uploadId);
    }
    
    return NextResponse.json(
      { error: 'Failed to finalize upload', details: error.message },
      { status: 500 }
    );
  }
}