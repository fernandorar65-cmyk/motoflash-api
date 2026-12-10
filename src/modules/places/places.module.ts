import { Module } from '@nestjs/common';
import { PlacesService } from './application/places.service';
import { PlacesRepository } from './domain/places.repository';
import { InMemoryPlacesRepository } from './infrastructure/in-memory-places.repository';
import { PlacesController } from './presentation/places.controller';

@Module({
  controllers: [PlacesController],
  providers: [
    PlacesService,
    { provide: PlacesRepository, useClass: InMemoryPlacesRepository },
  ],
})
export class PlacesModule {}
