// import { Subject } from 'rxjs';
// import { Socket } from 'socket.io-client';
// import { isServer } from '@igrajs/core/internal/state.js';
// import { Disposable } from '@igrajs/core/types/index.js';
// import { createSocket } from '@igrajs/core/internal/socket/index.js';
// import logger from '@igrajs/core/internal/logger.js';

// export type UpdatableOptions = {
//   enable?: boolean;
//   server?: string;
//   namespace?: string;
// };

// export const UpdatableOptions: UpdatableOptions = {
//   enable: true,
//   // useServer: false,
// };

// export abstract class Updatable<TData = any> implements Disposable {
//   constructor(options: UpdatableOptions) {
//     this.options = options;
//   }

//   async dispose() {
//     if (this.socket) this.socket.disconnect();
//   }

//   readonly onUpdated: Subject<void> = new Subject();
//   readonly onDataUpdated: Subject<TData> = new Subject();
//   data: TData;
//   options: UpdatableOptions;
//   socket: Socket;

//   protected internalUpdate?(): Promise<void>;
//   protected abstract getData(): Promise<TData>;
//   protected abstract setData(data: TData): Promise<void>;

//   async init() {
//     if (this.options.server && !isServer) {
//       if (!this.options.namespace) throw new Error('Namespace is required for server-client mode');
//       if (!this.options.server) throw new Error('Server is required');

//       this.connectSocket();
//     }

//     return this;
//   }

//   connectSocket() {
//     if (isServer) return;
//     const { namespace, server } = this.options;

//     const socket = createSocket(server, namespace);

//     socket.on('connect', () => {
//       socket.emit('init', this.options);
//     });

//     socket.on('update', async (data: TData) => {
//       logger.log(`Socket update: ${namespace}`);
//       console.dir(data);
//       this.setData(data);
//     });

//     socket.connect();
//   }

//   private _updating = false;
//   async update() {
//     if (this._updating || !this.options.enable) return;
//     this._updating = true;

//     try {
//       await this.internalUpdate();

//       this.onUpdated.next();

//       if (isServer) await this.updateData();
//     } finally {
//       this._updating = false;
//     }
//   }

//   async updateData(data: TData = null) {
//     this.data = data ?? (await this.getData());
//     this.onDataUpdated.next(this.data);
//   }
// }
