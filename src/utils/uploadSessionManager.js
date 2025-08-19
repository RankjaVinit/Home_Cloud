// utils/uploadSessionManager.js

class UploadSessionManager {
  constructor() {
    this.sessions = new Map();
    this.cleanupInterval = null;
    this.startCleanupTimer();
  }

  createSession(uploadId, sessionData) {
    this.sessions.set(uploadId, {
      ...sessionData,
      createdAt: Date.now(),
      lastAccessed: Date.now()
    });
  }

  getSession(uploadId) {
    const session = this.sessions.get(uploadId);
    if (session) {
      session.lastAccessed = Date.now();
    }
    return session;
  }

  hasSession(uploadId) {
    return this.sessions.has(uploadId);
  }

  updateSession(uploadId, updates) {
    const session = this.sessions.get(uploadId);
    if (session) {
      Object.assign(session, updates, { lastAccessed: Date.now() });
    }
  }

  deleteSession(uploadId) {
    return this.sessions.delete(uploadId);
  }

  getAllSessions() {
    return Array.from(this.sessions.entries());
  }

  // Clean up old sessions (older than 1 hour)
  cleanup() {
    const now = Date.now();
    const maxAge = 60 * 60 * 1000; // 1 hour

    for (const [uploadId, session] of this.sessions) {
      if (now - session.lastAccessed > maxAge) {
        console.log(`Cleaning up expired session: ${uploadId}`);
        this.sessions.delete(uploadId);
        
        // Also clean up temp files if they exist
        try {
          const fs = require('fs');
          const path = require('path');
          
          if (session.tempDir && fs.existsSync(session.tempDir)) {
            // Remove all chunk files
            const files = fs.readdirSync(session.tempDir);
            for (const file of files) {
              const filePath = path.join(session.tempDir, file);
              fs.unlinkSync(filePath);
            }
            // Remove temp directory
            fs.rmdirSync(session.tempDir);
            console.log(`Cleaned up temp directory: ${session.tempDir}`);
          }
        } catch (error) {
          console.error(`Error cleaning up session ${uploadId}:`, error.message);
        }
      }
    }
  }

  startCleanupTimer() {
    // Run cleanup every 30 minutes
    this.cleanupInterval = setInterval(() => {
      this.cleanup();
    }, 30 * 60 * 1000);
  }

  stopCleanupTimer() {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  getStats() {
    return {
      totalSessions: this.sessions.size,
      sessions: this.getAllSessions().map(([id, session]) => ({
        id,
        fileName: session.fileName,
        fileSize: session.fileSize,
        totalChunks: session.totalChunks,
        receivedChunks: session.receivedChunks?.size || 0,
        createdAt: new Date(session.createdAt).toISOString(),
        lastAccessed: new Date(session.lastAccessed).toISOString()
      }))
    };
  }
}

// Create singleton instance
let sessionManager = null;

export function getSessionManager() {
  if (!sessionManager) {
    sessionManager = new UploadSessionManager();
  }
  return sessionManager;
}

export default getSessionManager;