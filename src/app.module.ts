import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { DriversModule } from './modules/drivers/drivers.module';
import { MotorcyclesModule } from './modules/motorcycles/motorcycles.module';
import { PlacesModule } from './modules/places/places.module';
import { RidesModule } from './modules/rides/rides.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    UsersModule,
    MotorcyclesModule,
    RidesModule,
    PlacesModule,
    DriversModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
