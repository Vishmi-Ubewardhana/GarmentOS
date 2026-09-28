import { useEffect, useState, useRef } from 'react';

export interface LiveEvent {
  id: string;
  event: string;
  timestamp: string;
  message: string;
  data: any;
}

export const useLiveFeed = () => {
  const [events, setEvents] = useState<LiveEvent[]>([]);
  const [connected, setConnected] = useState(false);
  const socketRef = useRef<WebSocket | null>(null);

  useEffect(() => {
    let reconnectTimeout: number;

    const connect = () => {
      console.log('Connecting to WebSocket live feed...');
      const wsUrl = `${import.meta.env.VITE_API_URL.replace(/^http/, 'ws')}/ws/feed`;
      const ws = new WebSocket(wsUrl);
      socketRef.current = ws;

      ws.onopen = () => {
        console.log('WebSocket connected successfully');
        setConnected(true);
      };

      ws.onmessage = (event) => {
        try {
          const parsed = JSON.parse(event.data);
          
          // Generate a user-friendly message based on event type
          let msg = 'New shopfloor event logged';
          if (parsed.event === 'PRODUCTION_ENTRY_CREATED') {
            msg = `Line ${parsed.data.production_line_id || 1} logged production entry: completed ${parsed.data.completed} units, target was ${parsed.data.target} (${parsed.data.efficiency}% efficiency).`;
          } else if (parsed.event === 'ATTENDANCE_LOGGED') {
            msg = `Operator ID ${parsed.data.worker_id} check-in status: ${parsed.data.status}.`;
          } else if (parsed.event === 'BULK_ATTENDANCE_LOGGED') {
            msg = `Bulk check-in completed: ${parsed.data.count} staff records logged.`;
          } else if (parsed.event === 'PONG') {
            return; // heartbeat pong, skip list addition
          }

          const newEvent: LiveEvent = {
            id: parsed.data?.id || Math.random().toString(),
            event: parsed.event,
            timestamp: new Date().toLocaleTimeString(),
            message: msg,
            data: parsed.data
          };

          setEvents((prev) => [newEvent, ...prev.slice(0, 49)]); // Keep last 50 events
        } catch (err) {
          console.error('Error parsing WebSocket message:', err);
        }
      };

      ws.onclose = () => {
        console.log('WebSocket disconnected');
        setConnected(false);
        // Attempt auto-reconnect after 3 seconds
        reconnectTimeout = window.setTimeout(connect, 3000);
      };

      ws.onerror = (err) => {
        console.error('WebSocket error:', err);
        ws.close();
      };
    };

    connect();

    return () => {
      if (socketRef.current) {
        socketRef.current.close();
      }
      clearTimeout(reconnectTimeout);
    };
  }, []);

  return { events, connected };
};
