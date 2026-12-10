import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MotorcyclesModule } from './motorcycles/motorcycles.module';
import { RidesModule } from './rides/rides.module';
import { UsersModule } from './users/users.module';

@Module({
  imports: [UsersModule, MotorcyclesModule, RidesModule],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
