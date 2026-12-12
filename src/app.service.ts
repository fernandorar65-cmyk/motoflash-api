import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    return {
      name: 'MotoFlash API',
      version: 'v1',
      currency: 'PEN',
      timezone: 'America/Lima',
      docs: '/docs',
      swaggerJson: '/docs-json',
      host: 'Azure Functions HTTP + NestJS',
    };
  }
}
