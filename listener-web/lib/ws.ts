export type ServerState = {
  type: "state";
  sessionId: string;
  currentTrack: any | null;
  positionMs: number;
  isPlaying: boolean;
  serverTs: number;
  queue: any[];
};

export function connectWs(
  sessionId: string,
  onState: (s: ServerState) => void,
  onEnded: () => void,
) {
  // KITA UBAH KE IP LOKAL, BUKAN NGROK, UNTUK MENGHINDARI BLOKIR
  const url = `ws://192.168.31.217:8080/ws?session=${sessionId}&role=listener`;

  let ws: WebSocket;
  let closed = false;

  const open = () => {
    ws = new WebSocket(url);
    ws.onmessage = (e) => {
      const msg = JSON.parse(e.data);
      if (msg.type === "state") onState(msg);
      if (msg.type === "ended") onEnded();
    };
    ws.onclose = () => {
      if (!closed) setTimeout(open, 2000);
    };
    ws.onerror = (e) => {
      console.error("WebSocket error:", e);
    };
  };
  open();

  return () => {
    closed = true;
    ws?.close();
  };
}
