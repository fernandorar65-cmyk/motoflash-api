import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { DriverDocumentEntity } from '../database/entities/driver-document.entity';
import { OfferEntity } from '../database/entities/offer.entity';
import { PlaceEntity } from '../database/entities/place.entity';
import { QuoteEntity } from '../database/entities/quote.entity';
import { RatingEntity } from '../database/entities/rating.entity';
import { TripMessageEntity } from '../database/entities/trip-message.entity';
import { TripEntity } from '../database/entities/trip.entity';
import { UserEntity } from '../database/entities/user.entity';
import {
  AppSettingsEntity,
  DeviceTokenEntity,
  EmergencyContactEntity,
  FavoriteEntity,
  IdempotencyEntity,
  LedgerEntryEntity,
  NotificationEntity,
  OtpEntity,
  PaymentMethodEntity,
  RefreshTokenEntity,
  UserRecentPlaceEntity,
} from '../database/entities/user-extra.entity';
import {
  messageToRecord,
  offerToRecord,
  placeToRecord,
  quoteToRecord,
  ratingToRecord,
  tripFromRecord,
  tripToRecord,
  userFromRecord,
  userToRecord,
} from '../database/mappers';
import {
  DocumentRecord,
  FavoriteRecord,
  LedgerRecord,
  MessageRecord,
  NotificationRecord,
  OfferRecord,
  PaymentMethodRecord,
  PlaceRecord,
  QuoteRecord,
  RatingRecord,
  TripRecord,
  UserRecord,
} from './types';

export type AppSettings = {
  commissionPercent: number;
  city: string;
  currency: string;
};

@Injectable()
export class AppStoreService {
  constructor(
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokens: Repository<RefreshTokenEntity>,
    @InjectRepository(OtpEntity) private readonly otps: Repository<OtpEntity>,
    @InjectRepository(PlaceEntity) private readonly places: Repository<PlaceEntity>,
    @InjectRepository(UserRecentPlaceEntity)
    private readonly recentPlaces: Repository<UserRecentPlaceEntity>,
    @InjectRepository(QuoteEntity) private readonly quotes: Repository<QuoteEntity>,
    @InjectRepository(TripEntity) private readonly trips: Repository<TripEntity>,
    @InjectRepository(OfferEntity) private readonly offers: Repository<OfferEntity>,
    @InjectRepository(TripMessageEntity)
    private readonly messages: Repository<TripMessageEntity>,
    @InjectRepository(RatingEntity) private readonly ratings: Repository<RatingEntity>,
    @InjectRepository(DriverDocumentEntity)
    private readonly documents: Repository<DriverDocumentEntity>,
    @InjectRepository(DeviceTokenEntity)
    private readonly deviceTokens: Repository<DeviceTokenEntity>,
    @InjectRepository(PaymentMethodEntity)
    private readonly paymentMethods: Repository<PaymentMethodEntity>,
    @InjectRepository(FavoriteEntity) private readonly favorites: Repository<FavoriteEntity>,
    @InjectRepository(EmergencyContactEntity)
    private readonly emergencyContacts: Repository<EmergencyContactEntity>,
    @InjectRepository(NotificationEntity)
    private readonly notifications: Repository<NotificationEntity>,
    @InjectRepository(LedgerEntryEntity)
    private readonly ledger: Repository<LedgerEntryEntity>,
    @InjectRepository(IdempotencyEntity)
    private readonly idempotency: Repository<IdempotencyEntity>,
    @InjectRepository(AppSettingsEntity)
    private readonly settings: Repository<AppSettingsEntity>,
  ) {}

  async getSettings(): Promise<AppSettings> {
    const row = await this.settings.findOne({ where: { id: 'default' } });
    return {
      commissionPercent: Number(row?.commissionPercent ?? 15),
      city: row?.city ?? 'Lima',
      currency: row?.currency ?? 'PEN',
    };
  }

  async patchSettings(patch: Partial<AppSettings>): Promise<AppSettings> {
    const current = await this.getSettings();
    const next = { ...current, ...patch };
    await this.settings.save({ id: 'default', ...next });
    return next;
  }

  async findUserById(id: string) {
    const row = await this.users.findOne({ where: { id } });
    return row ? userToRecord(row) : undefined;
  }

  async findUserByIdentifier(identifier: string) {
    const row = await this.users.findOne({ where: { identifier } });
    return row ? userToRecord(row) : undefined;
  }

  async listUsers(): Promise<UserRecord[]> {
    const rows = await this.users.find();
    return rows.map(userToRecord);
  }

  async saveUser(user: UserRecord) {
    await this.users.save(userFromRecord(user));
    return user;
  }

  async saveRefreshToken(token: string, userId: string, expiresAt: Date) {
    await this.refreshTokens.save({ token, userId, expiresAt });
  }

  async getRefreshToken(token: string) {
    return this.refreshTokens.findOne({ where: { token } });
  }

  async deleteRefreshToken(token: string) {
    await this.refreshTokens.delete({ token });
  }

  async saveOtp(identifier: string, code: string, expiresAt: Date) {
    await this.otps.save({ identifier, code, expiresAt });
  }

  async getOtp(identifier: string) {
    return this.otps.findOne({ where: { identifier } });
  }

  async deleteOtp(identifier: string) {
    await this.otps.delete({ identifier });
  }

  async getPlace(id: string): Promise<PlaceRecord | undefined> {
    const row = await this.places.findOne({ where: { id } });
    return row ? placeToRecord(row) : undefined;
  }

  async listPlaces(): Promise<PlaceRecord[]> {
    return (await this.places.find()).map(placeToRecord);
  }

  async getRecentPlaceIds(userId: string): Promise<string[]> {
    const rows = await this.recentPlaces.find({
      where: { userId },
      order: { sortOrder: 'ASC' },
    });
    return rows.map((r) => r.placeId);
  }

  async setRecentPlaceIds(userId: string, placeIds: string[]) {
    await this.recentPlaces.delete({ userId });
    await this.recentPlaces.save(
      placeIds.map((placeId, index) => ({ userId, placeId, sortOrder: index })),
    );
  }

  async getQuote(id: string): Promise<QuoteRecord | undefined> {
    const row = await this.quotes.findOne({ where: { id } });
    return row ? quoteToRecord(row) : undefined;
  }

  async saveQuote(quote: QuoteRecord) {
    await this.quotes.save({
      ...quote,
      farePen: quote.farePen,
      distanceKm: quote.distanceKm,
    } as QuoteEntity);
    return quote;
  }

  async getTrip(id: string): Promise<TripRecord | undefined> {
    const row = await this.trips.findOne({ where: { id } });
    return row ? tripToRecord(row) : undefined;
  }

  async listTrips(): Promise<TripRecord[]> {
    return (await this.trips.find()).map(tripToRecord);
  }

  async saveTrip(trip: TripRecord) {
    await this.trips.save(tripFromRecord(trip));
    return trip;
  }

  async listOffers(): Promise<OfferRecord[]> {
    return (await this.offers.find()).map(offerToRecord);
  }

  async getOffer(id: string) {
    const row = await this.offers.findOne({ where: { id } });
    return row ? offerToRecord(row) : undefined;
  }

  async saveOffer(offer: OfferRecord) {
    await this.offers.save({ ...offer, farePen: offer.farePen } as OfferEntity);
    return offer;
  }

  async listMessages(tripId: string): Promise<MessageRecord[]> {
    const rows = await this.messages.find({
      where: { tripId },
      order: { createdAt: 'ASC' },
    });
    return rows.map(messageToRecord);
  }

  async saveMessage(message: MessageRecord) {
    await this.messages.save({
      id: message.id,
      tripId: message.tripId,
      senderId: message.senderId,
      text: message.text,
      readBy: message.readBy,
      createdAt: message.createdAt,
    });
    return message;
  }

  async listRatingsByTrip(tripId: string): Promise<RatingRecord[]> {
    return (await this.ratings.find({ where: { tripId } })).map(ratingToRecord);
  }

  async listRatingsToUser(userId: string): Promise<RatingRecord[]> {
    return (await this.ratings.find({ where: { toUserId: userId } })).map(ratingToRecord);
  }

  async listAllRatings(): Promise<RatingRecord[]> {
    return (await this.ratings.find()).map(ratingToRecord);
  }

  async saveRating(rating: RatingRecord) {
    await this.ratings.save({
      ...rating,
      tags: rating.tags,
    } as RatingEntity);
    return rating;
  }

  async listDocuments(driverId: string): Promise<DocumentRecord[]> {
    return this.documents.find({ where: { driverId } });
  }

  async saveDocument(doc: DocumentRecord) {
    await this.documents.save(doc);
    return doc;
  }

  async listDeviceTokens(userId: string) {
    return (await this.deviceTokens.find({ where: { userId } })).map((r) => r.token);
  }

  async replaceDeviceTokens(userId: string, tokens: string[]) {
    await this.deviceTokens.delete({ userId });
    if (tokens.length) {
      await this.deviceTokens.save(tokens.map((token) => ({ token, userId })));
    }
  }

  async listPaymentMethods(userId: string): Promise<PaymentMethodRecord[]> {
    return this.paymentMethods.find({ where: { userId } });
  }

  async savePaymentMethod(method: PaymentMethodRecord) {
    await this.paymentMethods.save(method);
    return method;
  }

  async listFavorites(userId: string): Promise<FavoriteRecord[]> {
    return this.favorites.find({ where: { userId } });
  }

  async saveFavorite(fav: FavoriteRecord) {
    await this.favorites.save(fav);
    return fav;
  }

  async deleteFavorite(userId: string, id: string) {
    await this.favorites.delete({ id, userId });
  }

  async listEmergencyContacts(userId: string) {
    const rows = await this.emergencyContacts.find({ where: { userId } });
    return rows.map((r) => ({ name: r.name, phone: r.phone }));
  }

  async replaceEmergencyContacts(
    userId: string,
    contacts: { name: string; phone: string }[],
  ) {
    await this.emergencyContacts.delete({ userId });
    if (contacts.length) {
      await this.emergencyContacts.save(
        contacts.map((c, i) => ({
          id: `${userId}_emg_${i}`,
          userId,
          name: c.name,
          phone: c.phone,
        })),
      );
    }
  }

  async listNotifications(userId: string): Promise<NotificationRecord[]> {
    return this.notifications.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async saveNotification(n: NotificationRecord) {
    await this.notifications.save(n);
    return n;
  }

  async updateNotification(n: NotificationRecord) {
    await this.notifications.save(n);
    return n;
  }

  async markAllNotificationsRead(userId: string) {
    await this.notifications.update({ userId }, { read: true });
  }

  async listLedger(userId: string): Promise<LedgerRecord[]> {
    const rows = await this.ledger.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
    return rows.map((r) => ({
      ...r,
      amountPen: Number(r.amountPen),
    }));
  }

  async addLedgerEntry(entry: LedgerRecord) {
    await this.ledger.save({ ...entry, amountPen: entry.amountPen });
    return entry;
  }

  async getIdempotency(key: string) {
    const row = await this.idempotency.findOne({ where: { key } });
    return row?.response;
  }

  async setIdempotency(key: string, response: unknown) {
    await this.idempotency.save({ key, response });
  }
}