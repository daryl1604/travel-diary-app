export interface LocationCoords {
  latitude: number;
  longitude: number;
}

export interface TravelEntry {
  id: string;
  imageUri: string;
  address: string;
  description?: string;
  createdAt: string;
  location: LocationCoords;
}
