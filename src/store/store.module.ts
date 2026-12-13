import { Global, Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { AppStoreService } from './app-store.service';

@Global()
@Module({
  imports: [DatabaseModule],
  providers: [AppStoreService],
  exports: [AppStoreService],
})
export class StoreModule {}