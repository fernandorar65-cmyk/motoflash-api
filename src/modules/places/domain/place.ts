import { PlaceCategory } from './place-category';

export type Place = {
  id: string;
  name: string;
  address: string;
  district: string;
  category: PlaceCategory;
  routeNote?: string;
  latitude: number;
  longitude: number;
};
