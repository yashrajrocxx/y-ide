class WebSocketService {
  constructor() {
    this.socket = null;
    this.listeners = {
      file_system_changed: [],
      agent_log: [],
      agent_diff_proposal: [],
      live_server_status: []
    };
    this.username = null;
    this.reconnectTimer = null;
  }

  connect(username) {
    if (this.socket && this.username === username) return;
    this.username = username;
    this.disconnect();

    const protocol = typeof window !== 'undefined' && window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const host = typeof window !== 'undefined' ? (window.location.host || 'localhost:5173') : 'localhost:5173';
    const wsBase = import.meta.env.VITE_WS_URL || `${protocol}//${host}`;
    const wsUrl = `${wsBase}/ws/${username}`;
    try {
      this.socket = new WebSocket(wsUrl);

      this.socket.onopen = () => {
        console.log(`[WS] Connected to general synchronization hub for ${username}`);
      };

      this.socket.onmessage = (event) => {
        if (event.data === "pong") return;
        try {
          const data = JSON.parse(event.data);
          if (data && data.type && this.listeners[data.type]) {
            this.listeners[data.type].forEach(callback => callback(data));
          }
        } catch (e) {
          console.error("[WS] Message parsing error:", e);
        }
      };

      this.socket.onclose = () => {
        console.log("[WS] Disconnected. Attempting reconnect in 3s...");
        this.reconnectTimer = setTimeout(() => {
          if (this.username) this.connect(this.username);
        }, 3000);
      };
    } catch (e) {
      console.error("[WS] Connection error:", e);
    }
  }

  disconnect() {
    if (this.reconnectTimer) clearTimeout(this.reconnectTimer);
    if (this.socket) {
      this.socket.onclose = null;
      this.socket.close();
      this.socket = null;
    }
  }

  subscribe(event, callback) {
    if (this.listeners[event]) {
      this.listeners[event].push(callback);
    }
    return () => {
      if (this.listeners[event]) {
        this.listeners[event] = this.listeners[event].filter(cb => cb !== callback);
      }
    };
  }

  sendPing() {
    if (this.socket && this.socket.readyState === WebSocket.OPEN) {
      this.socket.send("ping");
    }
  }
}

export const wsService = new WebSocketService();
