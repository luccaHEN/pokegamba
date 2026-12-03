import Peer, { type DataConnection } from 'peerjs';
import type { PeerMessage, PublicArenaSlot } from '../types/battle';

export const PUBLIC_ARENA_SLOTS = [
  { id: 'arena-1', name: 'Arena 1 (Kanto)' },
  { id: 'arena-2', name: 'Arena 2 (Johto)' },
  { id: 'arena-3', name: 'Arena 3 (Hoenn)' },
  { id: 'arena-4', name: 'Arena 4 (Sinnoh)' },
];

export type PeerServiceEvents = {
  onOpen: (peerId: string) => void;
  onConnected: (remotePeerId: string) => void;
  onData: (data: PeerMessage) => void;
  onDisconnected: () => void;
  onError: (err: Error) => void;
};

export class PeerBattleService {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private events: PeerServiceEvents;
  private sendQueue: PeerMessage[] = [];
  private connectTimeout: ReturnType<typeof setTimeout> | null = null;
  private isDestroyed: boolean = false;
  public isHost: boolean = false;
  public myId: string = '';
  public remoteId: string = '';
  public hostPlayerName: string = '';
  public isBattling: boolean = false;

  constructor(events: PeerServiceEvents) {
    this.events = events;
  }

  public setBattling(isBattling: boolean) {
    this.isBattling = isBattling;
  }

  // Create room as Host
  public createRoom(roomId: string, hostPlayerName: string = 'Treinador') {
    this.isHost = true;
    this.hostPlayerName = hostPlayerName;
    this.isBattling = false;
    this.destroy();
    this.isDestroyed = false;

    const fullRoomId = `pkms-${roomId.toLowerCase().trim()}`;
    this.peer = new Peer(fullRoomId, {
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' },
          { urls: 'stun:stun4.l.google.com:19302' },
        ],
      },
    });

    this.peer.on('open', (id) => {
      this.myId = id;
      this.events.onOpen(id);
    });

    this.peer.on('connection', (connection) => {
      // 1. Check if this is a lobby scanner probe (using metadata or label)
      const isScanProbe = Boolean(
        (connection.metadata && (connection.metadata as { isScan?: boolean }).isScan) ||
        connection.label === 'SCAN_PROBE'
      );

      if (isScanProbe) {
        const sendScanResponse = () => {
          try {
            connection.send({
              type: 'ROOM_INFO',
              hostName: this.hostPlayerName || 'Treinador',
              status: this.isBattling ? 'BATTLING' : 'WAITING'
            });
          } catch (e) {
            // ignore
          }
          setTimeout(() => {
            try { connection.close(); } catch {}
          }, 150);
        };

        if (connection.open) {
          sendScanResponse();
        } else {
          connection.on('open', sendScanResponse);
        }
        return; // CRITICAL: Do NOT set this.conn or call setupConnection for a scan probe!
      }

      // 2. Also listen for unlabelled QUERY_ROOM message as fallback
      connection.on('data', (raw) => {
        const data = raw as PeerMessage;
        if (data && data.type === 'QUERY_ROOM') {
          try {
            connection.send({
              type: 'ROOM_INFO',
              hostName: this.hostPlayerName || 'Treinador',
              status: this.isBattling ? 'BATTLING' : 'WAITING'
            });
          } catch (e) {
            // ignore
          }
          setTimeout(() => {
            try { connection.close(); } catch {}
          }, 150);
        }
      });

      // 3. If host already has an active, open connection with an opponent (different peer), reject extra 3rd player
      if (this.conn && this.conn.open && this.conn.peer !== connection.peer) {
        const reject = () => {
          try {
            connection.send({ type: 'ROOM_FULL' });
          } catch (e) {
            // ignore
          }
          setTimeout(() => {
            try { connection.close(); } catch (e) {}
          }, 350);
        };

        if (connection.open) {
          reject();
        } else {
          connection.on('open', reject);
        }
        return;
      }

      if (this.conn && !this.conn.open) {
        try { this.conn.close(); } catch {}
        this.conn = null;
      }

      this.conn = connection;
      this.remoteId = connection.peer;
      this.setupConnection(connection);
    });

    this.peer.on('error', (err) => {
      this.events.onError(err);
    });

    this.peer.on('disconnected', () => {
      // Reconnect if signaling server blips
      if (!this.isDestroyed) {
        this.peer?.reconnect();
      }
    });
  }

  // Join room as Guest
  public joinRoom(roomId: string) {
    this.isHost = false;
    this.destroy();
    this.isDestroyed = false;

    this.peer = new Peer({
      debug: 1,
      config: {
        iceServers: [
          { urls: 'stun:stun.l.google.com:19302' },
          { urls: 'stun:stun1.l.google.com:19302' },
          { urls: 'stun:stun2.l.google.com:19302' },
          { urls: 'stun:stun3.l.google.com:19302' },
          { urls: 'stun:stun4.l.google.com:19302' },
        ],
      },
    });

    const startTimeout = () => {
      this.clearConnectTimeout();
      this.connectTimeout = setTimeout(() => {
        if (this.isDestroyed) return;
        if (!this.conn || !this.conn.open) {
          const timeoutErr = new Error('Tempo esgotado ao conectar na sala.') as Error & { type?: string };
          timeoutErr.type = 'connection-timeout';
          this.events.onError(timeoutErr);
        }
      }, 10000);
    };

    startTimeout();

    this.peer.on('open', (id) => {
      if (this.isDestroyed) return;
      this.myId = id;
      this.events.onOpen(id);

      const targetRoomId = `pkms-${roomId.toLowerCase().trim()}`;
      const connection = this.peer!.connect(targetRoomId, {
        reliable: true
      });

      this.conn = connection;
      this.remoteId = targetRoomId;
      this.setupConnection(connection);
    });

    this.peer.on('disconnected', () => {
      if (!this.isDestroyed) {
        this.peer?.reconnect();
      }
    });

    this.peer.on('error', (err) => {
      this.clearConnectTimeout();
      this.events.onError(err);
    });
  }

  private clearConnectTimeout() {
    if (this.connectTimeout) {
      clearTimeout(this.connectTimeout);
      this.connectTimeout = null;
    }
  }

  private setupConnection(targetConn?: DataConnection) {
    const conn = targetConn || this.conn;
    if (!conn) return;

    const onOpen = () => {
      if (this.conn !== conn || this.isDestroyed) return;
      this.clearConnectTimeout();
      this.flushQueue();
      this.events.onConnected(this.remoteId);
    };

    if (conn.open) {
      onOpen();
    } else {
      conn.on('open', onOpen);
    }

    conn.on('data', (data) => {
      if (this.conn !== conn || this.isDestroyed) return;
      this.events.onData(data as PeerMessage);
    });

    conn.on('close', () => {
      if (this.conn !== conn) return;
      this.clearConnectTimeout();
      this.conn = null;
      if (!this.isDestroyed) {
        this.events.onDisconnected();
      }
    });

    conn.on('error', (err) => {
      if (this.conn !== conn) return;
      this.clearConnectTimeout();
      if (!this.isDestroyed) {
        this.events.onError(err as Error);
      }
    });
  }

  private flushQueue() {
    if (this.conn && this.conn.open) {
      while (this.sendQueue.length > 0) {
        const msg = this.sendQueue.shift();
        if (msg) {
          try {
            this.conn.send(msg);
          } catch (e) {
            console.error('Failed to flush message:', e);
          }
        }
      }
    }
  }

  public send(msg: PeerMessage) {
    if (this.conn && this.conn.open) {
      try {
        this.conn.send(msg);
      } catch {
        this.sendQueue.push(msg);
      }
    } else {
      this.sendQueue.push(msg);
    }
  }

  public destroy() {
    this.isDestroyed = true;
    this.clearConnectTimeout();
    this.sendQueue = [];
    if (this.conn) {
      try {
        this.conn.close();
      } catch {
        // ignore
      }
      this.conn = null;
    }
    if (this.peer) {
      try {
        this.peer.destroy();
      } catch {
        // ignore
      }
      this.peer = null;
    }
  }

  // Scan public arena slots to discover online hosts and active games
  public static async scanPublicArenas(
    slots: { id: string; name: string }[] = PUBLIC_ARENA_SLOTS,
    timeoutMs: number = 3000
  ): Promise<PublicArenaSlot[]> {
    return new Promise((resolve) => {
      let isSettled = false;
      const results: PublicArenaSlot[] = slots.map((s) => ({
        id: s.id,
        name: s.name,
        status: 'CHECKING'
      }));

      let tempPeer: Peer | null = null;
      try {
        tempPeer = new Peer({
          debug: 0,
          config: {
            iceServers: [
              { urls: 'stun:stun.l.google.com:19302' },
              { urls: 'stun:stun1.l.google.com:19302' }
            ]
          }
        });
      } catch {
        return resolve(slots.map((s) => ({ id: s.id, name: s.name, status: 'EMPTY' })));
      }

      const checkSettled = () => {
        if (isSettled) return;
        const stillChecking = results.some((r) => r.status === 'CHECKING');
        if (!stillChecking) {
          finish();
        }
      };

      const finish = () => {
        if (isSettled) return;
        isSettled = true;
        clearTimeout(timer);
        results.forEach((r) => {
          if (r.status === 'CHECKING') {
            r.status = 'EMPTY';
          }
        });
        try {
          tempPeer?.destroy();
        } catch {
          // ignore
        }
        resolve(results);
      };

      const timer = setTimeout(finish, timeoutMs);

      // Handle peer-level errors (like peer-unavailable for empty rooms)
      tempPeer.on('error', (err: unknown) => {
        const errorObj = err as { message?: string; type?: string };
        const msg = String(errorObj?.message || errorObj?.type || '');
        slots.forEach((slot, idx) => {
          const targetRoomId = `pkms-${slot.id.toLowerCase().trim()}`;
          if (msg.toLowerCase().includes(targetRoomId.toLowerCase())) {
            if (results[idx].status === 'CHECKING') {
              results[idx].status = 'EMPTY';
            }
          }
        });
        checkSettled();
      });

      tempPeer.on('open', () => {
        slots.forEach((slot, idx) => {
          const targetRoomId = `pkms-${slot.id.toLowerCase().trim()}`;
          try {
            const conn = tempPeer!.connect(targetRoomId, {
              label: 'SCAN_PROBE',
              metadata: { isScan: true },
              reliable: true
            });

            conn.on('data', (raw) => {
              const msg = raw as PeerMessage;
              if (msg && msg.type === 'ROOM_INFO') {
                results[idx].status = msg.status;
                results[idx].hostName = msg.hostName;
              } else if (msg && msg.type === 'ROOM_FULL') {
                results[idx].status = 'BATTLING';
              }
              try { conn.close(); } catch {}
              checkSettled();
            });

            conn.on('error', () => {
              if (results[idx].status === 'CHECKING') {
                results[idx].status = 'EMPTY';
              }
              checkSettled();
            });

            conn.on('close', () => {
              setTimeout(() => {
                if (results[idx].status === 'CHECKING') {
                  results[idx].status = 'EMPTY';
                }
                checkSettled();
              }, 250);
            });
          } catch {
            results[idx].status = 'EMPTY';
            checkSettled();
          }
        });
      });
    });
  }
}
