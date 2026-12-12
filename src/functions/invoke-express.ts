import { HttpRequest, HttpResponseInit } from '@azure/functions';
import type { Express } from 'express';
import { IncomingMessage, ServerResponse } from 'http';
import { Socket } from 'net';

export async function invokeExpress(
  server: Express,
  request: HttpRequest,
): Promise<HttpResponseInit> {
  const url = new URL(request.url);
  const body = request.body ? Buffer.from(await request.arrayBuffer()) : Buffer.alloc(0);

  return new Promise((resolve, reject) => {
    const socket = new Socket();
    const req = new IncomingMessage(socket);
    req.method = request.method;
    req.url = `${url.pathname}${url.search}`;
    req.headers = Object.fromEntries(request.headers.entries());
    req.httpVersion = '1.1';
    req.httpVersionMajor = 1;
    req.httpVersionMinor = 1;

    if (body.length) {
      req.push(body);
    }
    req.push(null);

    const res = new ServerResponse(req);
    const chunks: Buffer[] = [];

    const originalWrite = res.write.bind(res);
    const originalEnd = res.end.bind(res);

    res.write = ((chunk: unknown, ...args: unknown[]) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      return originalWrite(chunk as never, ...(args as never[]));
    }) as typeof res.write;

    res.end = ((chunk?: unknown, ...args: unknown[]) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(String(chunk)));
      originalEnd(chunk as never, ...(args as never[]));
      const raw = Buffer.concat(chunks);
      const contentType = String(res.getHeader('content-type') ?? '');
      const headers: Record<string, string> = {};
      for (const [key, value] of Object.entries(res.getHeaders())) {
        if (value !== undefined) {
          headers[key] = Array.isArray(value) ? value.join(',') : String(value);
        }
      }
      resolve({
        status: res.statusCode,
        headers,
        body: contentType.includes('json') ? raw.toString('utf8') : raw,
      });
    }) as typeof res.end;

    try {
      server(req, res);
    } catch (error) {
      reject(error);
    }
  });
}
