import { defaults } from '@igrajs/core/defaults.js';
import { merge } from '@igrajs/core/merge.js';
import { isServer } from '@igrajs/core/internal/state.js';
import { io, Manager, ManagerOptions, Socket } from 'socket.io-client';
import logger from '@igrajs/core/internal/logger.js';

const server = `http://${isServer ? 'localhost' : window.location.hostname}:8080`;

export type OpenSocketOptions = Partial<ManagerOptions> & {
  events?: {
    onConnect?: () => void;
    onConnectError?: (error: Error) => void;
    onDisconnect?: (reason: string) => void;
    onPing?: () => void;
    onError?: (error: Error) => void;
    onReconnect?: () => void;
    onReconnectAttempt?: (attempt?: number) => void;
    onReconnectError?: (error: Error) => void;
    onReconnectFailed?: () => void;
  };
};

export function createSocket(
  namespace: string,
  options: OpenSocketOptions = {},
) {
  options = merge(
    {
      forceNew: true,
      autoConnect: false,
    },
    options,
  );
  const manager = new Manager(server, options);
  const socket = manager.socket(`/${namespace}`);

  socket.on('connect', () => {
    logger.log(`Socket '${namespace}' connected.`);
  });

  const { events = {} } = options;
  // Socket events
  if (events.onConnect) socket.on('connect', events.onConnect);
  if (events.onConnectError) socket.on('connect_error', events.onConnectError);
  if (events.onDisconnect) socket.on('disconnect', events.onDisconnect);

  // Socket manager events
  if (events.onPing) manager.on('ping', events.onPing);
  if (events.onError) manager.on('error', events.onError);
  if (events.onReconnect) manager.on('reconnect', events.onReconnect);
  if (events.onReconnectAttempt)
    manager.on('reconnect_attempt', events.onReconnectAttempt);
  if (events.onReconnectError)
    manager.on('reconnect_error', events.onReconnectError);
  if (events.onReconnectFailed)
    manager.on('reconnect_failed', events.onReconnectFailed);

  return socket;
}

export async function emit<TData = void>(
  socket: Socket,
  event: string,
  body?: any,
) {
  return new Promise<TData>((resolve) => {
    socket.emit(event, body, (data: any) => {
      resolve(data);
    });
  });
}
