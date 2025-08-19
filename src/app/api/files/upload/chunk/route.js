
// app/api/files/upload/chunk/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import { writeFile } from 'fs/promises';
import { getSessionManager } from '@/utils/uploadSessionManager';

export async function POST(request) {
  try {
    const formData = await request.formData();
    const chunk = formData.get('chunk');
    const uploadId = formData.get('uploadId');
    const chunkIndex = parseInt(formData.get('chunkIndex'));
    const totalChunks = parseInt(formData.get('totalChunks'));
    
    const sessionManager = getSessionManager();
    
    if (!sessionManager.hasSession(uploadId)) {
      console.error(`Chunk upload failed: Session ${uploadId} not found`);
      return NextResponse.json(
        { error: 'Upload session not found' },
        { status: 404 }
      );
    }
    
    const session = sessionManager.getSession(uploadId);
    const chunkPath = path.join(session.tempDir, `chunk_${chunkIndex}`);
    
    // Write chunk to temporary file
    const chunkBuffer = Buffer.from(await chunk.arrayBuffer());
    await writeFile(chunkPath, chunkBuffer);
    
    // Mark chunk as received
    session.receivedChunks.add(chunkIndex);
    
    console.log(`Chunk ${chunkIndex + 1}/${totalChunks} received for upload ${uploadId}`);
    
    return NextResponse.json({
      success: true,
      chunkIndex,
      received: session.receivedChunks.size,
      total: totalChunks
    });
    
  } catch (error) {
    console.error('Error uploading chunk:', error);
    return NextResponse.json(
      { error: 'Failed to upload chunk', details: error.message },
      { status: 500 }
    );
  }
}