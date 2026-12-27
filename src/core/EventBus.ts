export type Handler<T = unknown> = (payload: T) => void;

export class EventBus {
  private map = new Map<string, Set<Handler<any>>>();

  on<T = unknown>(event: string, handler: Handler<T>): () => void {
    if (!this.map.has(event)) this.map.set(event, new Set());
    this.map.get(event)!.add(handler as Handler<any>);
    return () => this.off(event, handler);
  }

  off<T = unknown>(event: string, handler: Handler<T>): void {
    this.map.get(event)?.delete(handler as Handler<any>);
  }

  emit<T = unknown>(event: string, payload?: T): void {
    const set = this.map.get(event);
    if (!set) return;
    for (const h of [...set]) {
      try { h(payload); } catch (e) { console.error("EventBus handler error", event, e); }
    }
  }

  clear(): void { this.map.clear(); }
}
