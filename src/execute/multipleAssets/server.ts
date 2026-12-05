import fs from 'fs';
import { ICacheConfig, IParameterViteServe, TReturnGetFile, TValueMapper } from './types.js';
import mime from 'mime-types';
import http from 'node:http';
import { getFiles } from './build.js';
import { resolve } from 'path';
import { readSymlink, removeViteBase, replaceStartCharacter } from './utils/index.js';

const mimeTypes = {
  '.html': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.json': 'application/json',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf',
  '.eot': 'font/eot',
  '.otf': 'font/otf',
  '.wasm': 'application/wasm',
  '.mjs': 'text/javascript',
  '.txt': 'text/plain',
  '.xml': 'text/xml',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.webp': 'image/webp',
  '.wgsl': 'text/wgsl',
  '.ico': 'image/x-icon',
  '.tiff': 'image/tiff',
  '.gz': 'application/gzip',
  '.zip': 'application/zip',
  '.rar': 'application/x-rar-compressed',
  '.7z': 'application/x-7z-compressed',
};

function getContentType(file: string) {
  return mime.lookup(file);
}

async function handleWriteToServe(
  res: http.ServerResponse,
  contentType: string,
  path: string,
  cacheOption: ICacheConfig = {},
) {
  try {
    const file = await fs.promises.readFile(path);
    for (const key in cacheOption) {
      res.setHeader(key, cacheOption[key]);
    }
    // res.setHeader("Cache-Control", "max-age=31536000, immutable");
    res.setHeader('Content-Type', contentType);
    res.end(file);
  } catch (e) {
    console.error('[multipleAssets] Failed to serve:', path, e);
    res.statusCode = 404;
    res.write('');
    res.end();
  }
}

export async function ServerMiddleWare(payload: IParameterViteServe & { data?: TReturnGetFile }) {
  const { server, assets, options, data } = payload;
  const { mimeTypes: types = {}, ssr, cacheOptions = {} } = options || {};
  if (!assets || !assets.length) return;
  const { mapper: fileObject } = data || (await getFiles(assets, payload.options, payload.viteConfig));
  const mergeMimeTypes: Record<string, string | undefined> = {
    ...mimeTypes,
    ...types,
  };
  const base = replaceStartCharacter(payload.viteConfig?.base, '/');

  return () => {
    server.middlewares.use(async (req, res, next) => {
      // NOTE: remove first slash. url always forward slash.
      // NOTE: handle "%2Fetc/wwwroot" for absolute "/etc/wwwroot"
      // NOTE: handle "%2E%2E/%2E%2E/some/file.txt" for relative backward "../../some/file.txt"

      const pathname = new URL(req.originalUrl ?? '', `http://${req.headers.host}`).pathname.slice(
        1,
      );
      const file =
        fileObject![removeViteBase(pathname, base)] ??
        fileObject![removeViteBase(decodeURIComponent(pathname), base)];

      if (!file) {
        next();
        return;
      }

      let path = file.path;
      if (file.isSymLink) {
        try {
          const linkString = await readSymlink(path);
          path = resolve(file.root ?? '', linkString);
        } catch (error) {
          console.error('[multipleAssets] Failed to resolve symlink:', path, error);
          res.statusCode = 404;
          res.end();
          return;
        }
      }
      await handleBeforeWriteToServe(
        {
          res,
          ssr,
          cacheOptions,
          path,
          file,
          mergeMimeTypes,
        },
        () => next(),
      );
    });
  };
}

interface IPropsBeforeWriteToServe {
  file: TValueMapper | undefined;
  path: string;
  mergeMimeTypes: Record<string, string | undefined>;
  ssr?: boolean;
  cacheOptions: ICacheConfig;
  res: http.ServerResponse;
}

async function handleBeforeWriteToServe(data: IPropsBeforeWriteToServe, handleNext: () => void) {
  const { path, file, mergeMimeTypes, cacheOptions, ssr, res } = data;
  if (file) {
    const extension = path.substring(path.lastIndexOf('.'));
    const contentType =
      mergeMimeTypes[extension] ||
      getContentType(path) ||
      mergeMimeTypes['.html'] ||
      (getContentType('.html') as string);
    if (ssr)
      res.addListener('pipe', () => {
        void handleWriteToServe(res, contentType, path, cacheOptions);
      });
    else {
      await handleWriteToServe(res, contentType, path, cacheOptions);
    }
    return;
  }
  handleNext();
}
