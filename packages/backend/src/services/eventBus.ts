import { Response } from 'express';

interface SseClient {
  id: string;
  userId: string;
  res: Response;
}

class LiveEventBus {
  private clients: SseClient[] = [];

  addClient(userId: string, res: Response): string {
    const id = `sse_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    this.clients.push({ id, userId, res });
    return id;
  }

  removeClient(id: string): void {
    this.clients = this.clients.filter((c) => c.id !== id);
  }

  emitToUser(userId: string, event: string, data: unknown): void {
    const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
    for (const c of this.clients) {
      if (c.userId === userId) {
        c.res.write(payload);
      }
    }
  }
}

export const liveEventBus = new LiveEventBus();
