import { User } from './user';

export abstract class UsersRepository {
  abstract insert(user: User): void;
  abstract save(user: User): void;
  abstract list(): User[];
  abstract findById(id: string): User | undefined;
}
