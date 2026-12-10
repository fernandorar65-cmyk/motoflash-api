import { GeoPoint } from '../../../common/domain/geo-point';
import { UserRole } from './user-role';

export type User = {
  id: string;
  name: string;
  phone: string;
  role: UserRole;
  rating: number;
  currentLocation?: GeoPoint;
  createdAt: Date;
};
