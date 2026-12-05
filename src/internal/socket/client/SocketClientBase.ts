// import { Path, PathType } from '@igrajs/core/types/utils.js';
// import { Socket } from 'socket.io-client';
// import { emit, createSocket } from './client.js';
// import { Disposable } from '@igrajs/core/types/index.js';

// export abstract class SocketClientBase<TEvents extends object> implements Disposable {
//   constructor(
//     public server: string,
//     public namespace: string,
//   ) {
//     this.socket = createSocket(server, namespace);
//   }

//   socket: Socket;

//   async dispose() {
//     this.socket?.disconnect();
//   }

//   protected connect(): any {
//     const promise = new Promise<void>((resolve) => {
//       this.socket.on('connect', () => {
//         resolve();
//       });
//     });

//     this.socket.connect();

//     return promise;
//   }

//   timeout(ms: number) {
//     this.socket.timeout(ms);
//     return this;
//   }

//   async emit<TEvent extends Path<TEvents>, TData = any>(
//     event: TEvent,
//     data?: TData,
//   ): Promise<PathType<TEvents, TEvent>> {
//     if (!this.socket) return;

//     return emit(this.socket, event, data);
//   }

//   on<TEvent extends Path<TEvents>>(
//     event: TEvent,
//     callback: (data: PathType<TEvents, TEvent>) => void,
//   ) {
//     this.socket?.on(event, callback as any);
//   }

//   off(event: Path<TEvents>) {
//     this.socket?.off(event);
//   }
// }
