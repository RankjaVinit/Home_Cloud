// app/api/files/upload/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { writeFile, mkdir } from 'fs/promises';

const rootDir = process.env.ROOT_DIR;

export async function POST(request) {
  try {
    // Parse the incoming form data
    const formData = await request.formData();
    const file = formData.get('file');
    const uploadPath = formData.get('path') || '/';
    
    // Validate file
    if (!file) {
      return NextResponse.json(
        { error: 'No file provided' },
        { status: 400 }
      );
    }
    
    // Get file as array buffer and convert to Buffer
    const fileBuffer = Buffer.from(await file.arrayBuffer());
    
    // Create full path
    const targetDir = path.join(rootDir, uploadPath);
    const filePath = path.join(targetDir, file.name);
    
    // Ensure directory exists
    if (!fs.existsSync(targetDir)) {
      await mkdir(targetDir, { recursive: true });
    }
    
    // Write file to disk
    await writeFile(filePath, fileBuffer);
    
    // Return success response
    return NextResponse.json({
      success: true,
      message: 'File uploaded successfully',
      file: {
        name: file.name,
        size: fileBuffer.length,
        path: uploadPath,
        modified: new Date()
      }
    });
    
  } catch (error) {
    console.error('Error uploading file:', error);
    return NextResponse.json(
      { error: 'Failed to upload file', details: error.message },
      { status: 500 }
    );
  }
}

// Configure Next.js to handle large file uploads
export const config = {
  api: {
    bodyParser: false,
  },
};
