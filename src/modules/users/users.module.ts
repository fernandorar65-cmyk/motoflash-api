import { Module } from '@nestjs/common';
import { UsersService } from './application/users.service';
import { UsersRepository } from './domain/users.repository';
import { InMemoryUsersRepository } from './infrastructure/in-memory-users.repository';
import { UsersController } from './presentation/users.controller';

@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    { provide: UsersRepository, useClass: InMemoryUsersRepository },
  ],
  exports: [UsersService],
})
export class UsersModule {}
