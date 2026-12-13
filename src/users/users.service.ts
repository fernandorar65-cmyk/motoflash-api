import { HttpStatus, Injectable } from '@nestjs/common';
import { AuthUser } from '../common/auth/current-user.decorator';
import { hashPassword, verifyPassword } from '../common/crypto/password';
import { UserRole } from '../common/enums/user-role.enum';
import { ApiException } from '../common/http/api-exception';
import { paginate } from '../common/http/pagination';
import { prefixedId } from '../common/ids';
import { AppStoreService } from '../store/app-store.service';
import { UserRecord } from '../store/types';

@Injectable()
export class UsersService {
  constructor(private readonly store: AppStoreService) {}

  async getMe(user: AuthUser) {
    const record = await this.requireUser(user.id);
    return this.toProfile(record);
  }

  async patchMe(
    user: AuthUser,
    dto: { name?: string; phone?: string; photoUrl?: string; district?: string },
  ) {
    const record = await this.requireUser(user.id);
    Object.assign(record, dto);
    await this.store.saveUser(record);
    return this.toProfile(record);
  }

  async changePassword(user: AuthUser, currentPassword: string, newPassword: string) {
    const record = await this.requireUser(user.id);
    if (!verifyPassword(currentPassword, record.passwordHash)) {
      throw new ApiException(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'La contraseña actual no es correcta',
      );
    }
    record.passwordHash = hashPassword(newPassword);
    await this.store.saveUser(record);
    return { ok: true };
  }

  async stats(user: AuthUser) {
    const record = await this.requireUser(user.id);
    return {
      rating: record.rating,
      tripsCount: record.tripsCount,
      acceptanceRate: record.acceptanceRate ?? null,
      role: record.role,
    };
  }

  async addDeviceToken(user: AuthUser, token: string) {
    const tokens = await this.store.listDeviceTokens(user.id);
    if (!tokens.includes(token)) tokens.push(token);
    await this.store.replaceDeviceTokens(user.id, tokens);
    return { token };
  }

  async removeDeviceToken(user: AuthUser, token: string) {
    const tokens = (await this.store.listDeviceTokens(user.id)).filter((item) => item !== token);
    await this.store.replaceDeviceTokens(user.id, tokens);
    return { ok: true };
  }

  async listPaymentMethods(user: AuthUser) {
    return this.store.listPaymentMethods(user.id);
  }

  async addPaymentMethod(user: AuthUser, type: 'CASH' | 'YAPE', label?: string) {
    const method = {
      id: prefixedId('pay'),
      userId: user.id,
      type,
      label: label ?? (type === 'CASH' ? 'Efectivo' : 'Yape'),
    };
    await this.store.savePaymentMethod(method);
    return method;
  }

  async wallet(user: AuthUser) {
    const entries = await this.store.listLedger(user.id);
    const balancePen = entries.reduce((sum, entry) => sum + entry.amountPen, 0);
    return { balancePen: Math.round(balancePen * 100) / 100, currency: 'PEN' };
  }

  async ledger(
    user: AuthUser,
    type?: string,
    from?: string,
    to?: string,
    cursor?: string,
    limit?: number,
  ) {
    let entries = await this.store.listLedger(user.id);
    if (type) {
      const types = type.split(',');
      entries = entries.filter((entry) => types.includes(entry.type));
    }
    if (from) {
      entries = entries.filter((entry) => entry.createdAt >= new Date(`${from}T00:00:00-05:00`));
    }
    if (to) {
      entries = entries.filter(
        (entry) => entry.createdAt <= new Date(`${to}T23:59:59.999-05:00`),
      );
    }
    return paginate(entries, cursor, limit);
  }

  async favorites(user: AuthUser) {
    return this.store.listFavorites(user.id);
  }

  async addFavorite(
    user: AuthUser,
    dto: {
      label: string;
      kind: 'home' | 'work' | 'custom';
      latitude: number;
      longitude: number;
      address: string;
    },
  ) {
    const favorite = { id: prefixedId('fav'), userId: user.id, ...dto };
    await this.store.saveFavorite(favorite);
    return favorite;
  }

  async removeFavorite(user: AuthUser, id: string) {
    await this.store.deleteFavorite(user.id, id);
    return { ok: true };
  }

  async emergencyContacts(user: AuthUser) {
    return this.store.listEmergencyContacts(user.id);
  }

  async setEmergencyContacts(user: AuthUser, contacts: { name: string; phone: string }[]) {
    if (contacts.length > 3) {
      throw new ApiException(
        HttpStatus.BAD_REQUEST,
        'VALIDATION_ERROR',
        'Máximo 3 contactos de emergencia',
      );
    }
    await this.store.replaceEmergencyContacts(user.id, contacts);
    return contacts;
  }

  async notifications(user: AuthUser, unread?: boolean, cursor?: string, limit?: number) {
    let items = await this.store.listNotifications(user.id);
    if (unread) items = items.filter((item) => !item.read);
    return paginate(items, cursor, limit);
  }

  async readNotification(user: AuthUser, id: string) {
    const items = await this.store.listNotifications(user.id);
    const item = items.find((notification) => notification.id === id);
    if (!item) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Notificación no encontrada');
    }
    item.read = true;
    await this.store.updateNotification(item);
    return item;
  }

  async readAllNotifications(user: AuthUser) {
    await this.store.markAllNotificationsRead(user.id);
    return { ok: true };
  }

  async ratings(userId: string, cursor?: string, limit?: number) {
    await this.requireUser(userId);
    const all = await this.store.listRatingsToUser(userId);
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

  async requireUser(id: string) {
    const user = await this.store.findUserById(id);
    if (!user) {
      throw new ApiException(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Usuario no encontrado');
    }
    return user;
  }

  private async toProfile(record: UserRecord) {
    const docs =
      record.role === UserRole.DRIVER
        ? await this.store.listDocuments(record.id)
        : [];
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
          ? docs.map((doc) => ({
              type: doc.type,
              status: doc.status,
            }))
          : undefined,
    };
  }
}