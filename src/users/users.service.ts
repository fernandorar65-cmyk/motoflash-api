import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/auth/current-user.decorator';
import { hashPassword, verifyPassword } from '../common/crypto/password';
import { UserRole } from '../common/enums/user-role.enum';
import { ApiException } from '../common/http/api-exception';
import { paginate } from '../common/http/pagination';
import { prefixedId } from '../common/ids';
import { MemoryStore } from '../store/memory.store';
import { UserRecord } from '../store/types';

@Injectable()
export class UsersService {
  constructor(private readonly store: MemoryStore) {}

  getMe(user: AuthUser) {
    const record = this.requireUser(user.id);
    return this.toProfile(record);
  }

  patchMe(
    user: AuthUser,
    dto: { name?: string; phone?: string; photoUrl?: string; district?: string },
  ) {
    const record = this.requireUser(user.id);
    Object.assign(record, dto);
    this.store.users.set(record.id, record);
    return this.toProfile(record);
  }

  changePassword(user: AuthUser, currentPassword: string, newPassword: string) {
    const record = this.requireUser(user.id);
    if (!verifyPassword(currentPassword, record.passwordHash)) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'La contraseña actual no es correcta',
      );
    }
    record.passwordHash = hashPassword(newPassword);
    this.store.users.set(record.id, record);
    return { ok: true };
  }

  stats(user: AuthUser) {
    const record = this.requireUser(user.id);
    return {
      rating: record.rating,
      tripsCount: record.tripsCount,
      acceptanceRate: record.acceptanceRate ?? null,
      role: record.role,
    };
  }

  addDeviceToken(user: AuthUser, token: string) {
    const tokens = this.store.deviceTokens.get(user.id) ?? [];
    if (!tokens.includes(token)) tokens.push(token);
    this.store.deviceTokens.set(user.id, tokens);
    return { token };
  }

  removeDeviceToken(user: AuthUser, token: string) {
    const tokens = (this.store.deviceTokens.get(user.id) ?? []).filter((item) => item !== token);
    this.store.deviceTokens.set(user.id, tokens);
    return { ok: true };
  }

  listPaymentMethods(user: AuthUser) {
    return this.store.paymentMethods.get(user.id) ?? [];
  }

  addPaymentMethod(user: AuthUser, type: 'CASH' | 'YAPE', label?: string) {
    const methods = this.store.paymentMethods.get(user.id) ?? [];
    const method = {
      id: prefixedId('pay'),
      userId: user.id,
      type,
      label: label ?? (type === 'CASH' ? 'Efectivo' : 'Yape'),
    };
    methods.push(method);
    this.store.paymentMethods.set(user.id, methods);
    return method;
  }

  wallet(user: AuthUser) {
    const entries = this.store.ledger.get(user.id) ?? [];
    const balancePen = entries.reduce((sum, entry) => sum + entry.amountPen, 0);
    return { balancePen: Math.round(balancePen * 100) / 100, currency: 'PEN' };
  }

  ledger(user: AuthUser, type?: string, from?: string, to?: string, cursor?: string, limit?: number) {
    let entries = [...(this.store.ledger.get(user.id) ?? [])].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    if (type) {
      const types = type.split(',');
      entries = entries.filter((entry) => types.includes(entry.type));
    }
    if (from) entries = entries.filter((entry) => entry.createdAt >= new Date(`${from}T00:00:00-05:00`));
    if (to) entries = entries.filter((entry) => entry.createdAt <= new Date(`${to}T23:59:59.999-05:00`));
    return paginate(entries, cursor, limit);
  }

  favorites(user: AuthUser) {
    return this.store.favorites.get(user.id) ?? [];
  }

  addFavorite(
    user: AuthUser,
    dto: { label: string; kind: 'home' | 'work' | 'custom'; latitude: number; longitude: number; address: string },
  ) {
    const list = this.store.favorites.get(user.id) ?? [];
    const favorite = { id: prefixedId('fav'), userId: user.id, ...dto };
    list.push(favorite);
    this.store.favorites.set(user.id, list);
    return favorite;
  }

  removeFavorite(user: AuthUser, id: string) {
    const list = (this.store.favorites.get(user.id) ?? []).filter((item) => item.id !== id);
    this.store.favorites.set(user.id, list);
    return { ok: true };
  }

  emergencyContacts(user: AuthUser) {
    return this.store.emergencyContacts.get(user.id) ?? [];
  }

  setEmergencyContacts(user: AuthUser, contacts: { name: string; phone: string }[]) {
    if (contacts.length > 3) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        'Máximo 3 contactos de emergencia',
      );
    }
    this.store.emergencyContacts.set(user.id, contacts);
    return contacts;
  }

  notifications(user: AuthUser, unread?: boolean, cursor?: string, limit?: number) {
    let items = [...(this.store.notifications.get(user.id) ?? [])].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
    );
    if (unread) items = items.filter((item) => !item.read);
    return paginate(items, cursor, limit);
  }

  readNotification(user: AuthUser, id: string) {
    const items = this.store.notifications.get(user.id) ?? [];
    const item = items.find((notification) => notification.id === id);
    if (!item) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Notificación no encontrada');
    }
    item.read = true;
    return item;
  }

  readAllNotifications(user: AuthUser) {
    const items = this.store.notifications.get(user.id) ?? [];
    items.forEach((item) => {
      item.read = true;
    });
    return { ok: true };
  }

  ratings(userId: string, cursor?: string, limit?: number) {
    this.requireUser(userId);
    const all = [...this.store.ratings.values()].flat().filter((rating) => rating.toUserId === userId);
    return paginate(all, cursor, limit);
  }

  toPublicDriver(record: UserRecord) {
    return {
      id: record.id,
      name: record.name,
      rating: record.rating,
      tripsCount: record.tripsCount,
      status: record.driverStatus,
      district: record.district,
      location: record.location,
      heading: record.heading,
      vehicle: record.vehicle,
      minutes: 3,
    };
  }

  requireUser(id: string) {
    const user = this.store.users.get(id);
    if (!user) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Usuario no encontrado');
    }
    return user;
  }

  private toProfile(record: UserRecord) {
    return {
      id: record.id,
      name: record.name,
      role: record.role,
      phone: record.phone,
      email: record.email,
      photoUrl: record.photoUrl ?? null,
      district: record.district ?? null,
      rating: record.rating,
      documents:
        record.role === UserRole.DRIVER
          ? (this.store.documents.get(record.id) ?? []).map((doc) => ({
              type: doc.type,
              status: doc.status,
            }))
          : undefined,
    };
  }
}
