import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getHello() {
    return {
      name: 'MotoFlash API',
      description: 'Viajes en moto punto a punto, estilo Uber',
      docs: '/docs',
      swaggerJson: '/docs-json',
      endpoints: {
        users: '/users',
        motorcycles: '/motorcycles',
        rides: '/rides',
        quote: '/rides/quote',
        pending: '/rides/pending',
        places: '/places',
        drivers: '/drivers/nearby',
      },
    };
  }
}
