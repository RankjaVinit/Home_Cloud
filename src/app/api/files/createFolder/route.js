// app/api/files/createFolder/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';
import { mkdir } from 'fs/promises';

const rootDir = process.env.ROOT_DIR;

// const rootDir = rootDir;

export async function POST(request) {
  try {
    const { folderPath } = await request.json();
    
    if (!folderPath) {
      return NextResponse.json(
        { error: 'No folder path provided' },
        { status: 400 }
      );
    }
    
    const fullPath = path.join(rootDir, folderPath);
    
    // Check if path already exists
    if (fs.existsSync(fullPath)) {
      return NextResponse.json(
        { error: 'Folder already exists' },
        { status: 400 }
      );
    }
    
    // Create directory
    await mkdir(fullPath, { recursive: true });
    
    return NextResponse.json({
      success: true,
      message: 'Folder created successfully',
      folder: {
        name: path.basename(folderPath),
        path: folderPath,
        created: new Date()
      }
    });
    
  } catch (error) {
    console.error('Error creating folder:', error);
    return NextResponse.json(
      { error: 'Failed to create folder', details: error.message },
      { status: 500 }
    );
  }
}