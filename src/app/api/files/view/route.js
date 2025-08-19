// app/api/files/view/route.js
import { NextResponse } from 'next/server';
import path from 'path';
import fs from 'fs';

const rootDir = process.env.ROOT_DIR;

export async function POST(request) {
    try {
        const { filePath } = await request.json();
        console.log('Requested path:', filePath);

        const dirPath = path.join(rootDir, filePath);
        
        // Check if directory exists
        if (!fs.existsSync(dirPath)) {
            return NextResponse.json({ 
                files: [],
                error: 'Directory not found',
                status: 404 
            });
        }
        
        // Check if path is actually a directory
        const pathStat = fs.statSync(dirPath);
        if (!pathStat.isDirectory()) {
            return NextResponse.json({ 
                files: [],
                error: 'Path is not a directory',
                status: 400 
            });
        }

        // Read directory contents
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
        
        // Sort files: folders first, then alphabetically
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