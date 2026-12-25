import { callApi } from './api.ts';

export type LiveEvent = 'order:new' | 'order:updated' | 'menu:updated';
/** What the API gives a browser so it can listen to its own branch. */
export type LiveAccess = { url: string; publicKey: string; topic: string; token: string; seconds: number };

/** `connected` and `lost` come from here: anything may have been missed in between, so screens reload. */
type Listener = (event: LiveEvent | 'connected' | 'lost') => void;

const RETRY_MS = 5_000;
const HEARTBEAT_MS = 20_000;

const listeners = new Set<Listener>();
let isConnected = false;
let stop: (() => void) | undefined;

export const isLive = () => isConnected;

/** Calls `listener` for every live message. All of a page's listeners share one connection. */
export function listen(listener: Listener) {
  listeners.add(listener);
  stop ??= connect();
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0) return;
    stop?.();
    stop = undefined;
  };
}

function tell(event: Parameters<Listener>[0]) {
  for (const listener of listeners) listener(event);
}

/** Keeps one connection open, and opens a new one whenever it ends. Returns a function that stops it. */
function connect() {
  let socket: WebSocket | undefined;
  let timers: ReturnType<typeof setTimeout>[] = [];
  let stopped = false;

  function end() {
    for (const timer of timers) clearTimeout(timer);
    timers = [];
    if (socket) {
      // A dead connection can take minutes to report that it closed, so we don't wait for it.
      socket.onopen = socket.onmessage = socket.onclose = null;
      socket.close();
      socket = undefined;
    }
    if (isConnected) {
      isConnected = false;
      if (!stopped) tell('lost');
    }
  }

  function again() {
    end();
    if (!stopped) timers.push(setTimeout(open, RETRY_MS));
  }

  async function open() {
    let access: LiveAccess | undefined;
    try {
      access = await callApi<LiveAccess | undefined>('/realtime/token');
    } catch {
      return again();
    }
    // No answer to use means live messages are not set up here. The screens keep reloading by themselves.
    if (!access || stopped) return;

    const { url, publicKey, token, seconds } = access;
    const topic = `realtime:${access.topic}`;
    const opened = new WebSocket(
      `${url.replace(/^http/, 'ws')}/realtime/v1/websocket?apikey=${encodeURIComponent(publicKey)}&vsn=1.0.0`,
    );
    socket = opened;
    let unanswered = false;

    function heartbeat() {
      if (unanswered) return again();
      unanswered = true;
      opened.send(JSON.stringify({ topic: 'phoenix', event: 'heartbeat', payload: {}, ref: 'heartbeat' }));
      timers.push(setTimeout(heartbeat, HEARTBEAT_MS));
    }
    opened.onopen = () => {
      const config = { broadcast: { ack: false, self: false }, presence: { enabled: false }, private: true };
      opened.send(
        JSON.stringify({ topic, event: 'phx_join', payload: { config, access_token: token }, ref: 'join', join_ref: 'join' }),
      );
      heartbeat();
    };
    opened.onmessage = ({ data }) => {
      const message = JSON.parse(data);
      if (message.ref === 'heartbeat') {
        unanswered = false;
      } else if (message.topic !== topic) {
        return;
      } else if (message.event === 'broadcast') {
        tell(message.payload.event);
      } else if (message.event === 'phx_reply' && message.ref === 'join') {
        if (message.payload.status !== 'ok') return again();
        isConnected = true;
        tell('connected');
      } else if (message.event === 'phx_close' || message.event === 'phx_error') {
        again();
      }
    };
    opened.onclose = again;
    // A new connection gets a new token, a little before this one runs out.
    timers.push(setTimeout(again, (seconds - 5 * 60) * 1000));
  }

  open();
  return () => {
    stopped = true;
    end();
  };
}
