// app/api/files/upload/init/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { mkdir } from 'fs/promises';
import { getSessionManager } from '@/utils/uploadSessionManager';

const rootDir = process.env.ROOT_DIR;

export async function POST(request) {
  try {
    const { fileName, fileSize, totalChunks, path: uploadPath } = await request.json();
    
    const uploadId = Date.now().toString() + Math.random().toString(36).substr(2, 9);
    const targetDir = path.join(rootDir, uploadPath || '/');
    const tempDir = path.join(targetDir, '.temp', uploadId);
    
    // Ensure directories exist
    if (!fs.existsSync(targetDir)) {
      await mkdir(targetDir, { recursive: true });
    }
    
    if (!fs.existsSync(tempDir)) {
      await mkdir(tempDir, { recursive: true });
    }
    
    // Store upload session info using session manager
    const sessionManager = getSessionManager();
    sessionManager.createSession(uploadId, {
      fileName,
      fileSize,
      totalChunks,
      uploadPath,
      targetDir,
      tempDir,
      receivedChunks: new Set()
    });
    
    console.log(`Upload session created: ${uploadId} for file: ${fileName}`);
    
    return NextResponse.json({ uploadId, message: 'Upload session initialized' });
    
  } catch (error) {
    console.error('Error initializing upload:', error);
    return NextResponse.json(
      { error: 'Failed to initialize upload', details: error.message },
      { status: 500 }
    );
  }
}