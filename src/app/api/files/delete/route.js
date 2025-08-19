// app/api/files/delete/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { unlink, rmdir } from 'fs/promises';

const rootDir = process.env.ROOT_DIR;

// const rootDir = rootDir;

export async function POST(request) {
  try {
    const { filePath, isDirectory } = await request.json();
    
    if (!filePath) {
      return NextResponse.json(
        { error: 'No path provided' },
        { status: 400 }
      );
    }
    
    const fullPath = path.join(rootDir, filePath);
    
    // Ensure the path exists
    if (!fs.existsSync(fullPath)) {
      return NextResponse.json(
        { error: 'File or folder not found' },
        { status: 404 }
      );
    }
    
    // Delete file or directory
    if (isDirectory) {
      await rmdir(fullPath, { recursive: true });
    } else {
      await unlink(fullPath);
    }
    
    return NextResponse.json({
      success: true,
      message: `${isDirectory ? 'Folder' : 'File'} deleted successfully`,
    });
    
  } catch (error) {
    console.error('Error deleting file:', error);
    return NextResponse.json(
      { error: 'Failed to delete file', details: error.message },
      { status: 500 }
    );
  }
}