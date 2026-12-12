import { app, HttpRequest, InvocationContext } from '@azure/functions';
import { NestFactory } from '@nestjs/core';
import { ExpressAdapter } from '@nestjs/platform-express';
import express, { Express } from 'express';
import { AppModule } from '../app.module';
import { configureNestApp } from '../bootstrap';
import { invokeExpress } from './invoke-express';

let cached: Express | undefined;

async function getServer() {
  if (!cached) {
    const server = express();
    const nestApp = await NestFactory.create(AppModule, new ExpressAdapter(server));
    configureNestApp(nestApp);
    await nestApp.init();
    cached = server;
  }
  return cached;
}

async function handler(request: HttpRequest, context: InvocationContext) {
  context.log(`${request.method} ${request.url}`);
  const server = await getServer();
  return invokeExpress(server, request);
}

const methods = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS', 'HEAD'] as const;

function register(name: string, route: string) {
  app.http(name, {
    methods: [...methods],
    authLevel: 'anonymous',
    route,
    handler,
  });
}

register('authApi', 'v1/auth/{*segments}');
register('meRoot', 'v1/me');
register('meApi', 'v1/me/{*segments}');
register('placesRoot', 'v1/places');
register('placesApi', 'v1/places/{*segments}');
register('quotesRoot', 'v1/quotes');
register('quotesApi', 'v1/quotes/{*segments}');
register('driversRoot', 'v1/drivers');
register('driversApi', 'v1/drivers/{*segments}');
register('tripsRoot', 'v1/trips');
register('tripsApi', 'v1/trips/{*segments}');
register('usersApi', 'v1/users/{*segments}');
register('adminRoot', 'v1/admin/{*segments}');
register('docsApi', 'docs/{*segments}');
register('docsJson', 'docs-json');
register('rootApi', '/');
