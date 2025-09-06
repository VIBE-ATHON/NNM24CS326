// Mock WebSocket implementation for real-time updates
// In production, this would connect to a real WebSocket server

import { WebSocketEvent, Post } from './types';

type EventCallback = (event: WebSocketEvent) => void;

export class MockWebSocket {
  private static instance: MockWebSocket;
  private callbacks: Map<string, EventCallback[]> = new Map();
  private isConnected = false;
  private reconnectInterval: NodeJS.Timeout | null = null;

  static getInstance(): MockWebSocket {
    if (!MockWebSocket.instance) {
      MockWebSocket.instance = new MockWebSocket();
    }
    return MockWebSocket.instance;
  }

  connect(): Promise<void> {
    return new Promise((resolve) => {
      // Simulate connection delay
      setTimeout(() => {
        this.isConnected = true;
        this.emit('connection', { type: 'connection', data: { status: 'connected' }, timestamp: new Date() });
        resolve();
      }, 1000);
    });
  }

  disconnect(): void {
    this.isConnected = false;
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
    this.emit('disconnection', { type: 'disconnection', data: { status: 'disconnected' }, timestamp: new Date() });
  }

  on(event: string, callback: EventCallback): void {
    if (!this.callbacks.has(event)) {
      this.callbacks.set(event, []);
    }
    this.callbacks.get(event)!.push(callback);
  }

  off(event: string, callback: EventCallback): void {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    }
  }

  private emit(event: string, data: WebSocketEvent): void {
    const callbacks = this.callbacks.get(event);
    if (callbacks) {
      callbacks.forEach(callback => callback(data));
    }
  }

  // Simulate broadcasting new post to all connected clients
  broadcastNewPost(post: Post): void {
    if (!this.isConnected) return;
    
    setTimeout(() => {
      this.emit('new_post', {
        type: 'new_post',
        data: post,
        timestamp: new Date()
      });
    }, 100);
  }

  // Simulate broadcasting reaction update
  broadcastReactionUpdate(postId: string, emojiType: string, newCount: number): void {
    if (!this.isConnected) return;
    
    setTimeout(() => {
      this.emit('reaction_added', {
        type: 'reaction_added',
        data: { postId, emojiType, newCount },
        timestamp: new Date()
      });
    }, 50);
  }

  // Simulate broadcasting post removal
  broadcastPostRemoval(postId: string): void {
    if (!this.isConnected) return;
    
    setTimeout(() => {
      this.emit('post_removed', {
        type: 'post_removed',
        data: { postId },
        timestamp: new Date()
      });
    }, 100);
  }

  // Simulate trending updates
  broadcastTrendingUpdate(trendingPosts: Post[]): void {
    if (!this.isConnected) return;
    
    setTimeout(() => {
      this.emit('trending_update', {
        type: 'trending_update',
        data: { trendingPosts },
        timestamp: new Date()
      });
    }, 200);
  }

  getConnectionStatus(): boolean {
    return this.isConnected;
  }

  // Auto-reconnect functionality
  enableAutoReconnect(): void {
    if (this.reconnectInterval) return;
    
    this.reconnectInterval = setInterval(() => {
      if (!this.isConnected) {
        this.connect();
      }
    }, 5000);
  }

  disableAutoReconnect(): void {
    if (this.reconnectInterval) {
      clearInterval(this.reconnectInterval);
      this.reconnectInterval = null;
    }
  }
}

// Singleton instance for global use
export const websocket = MockWebSocket.getInstance();