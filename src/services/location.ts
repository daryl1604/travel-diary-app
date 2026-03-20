import * as Location from 'expo-location';

import { LocationCoords } from '../types/travelEntry';

export async function requestLocationPermission(): Promise<boolean> {
  const permission = await Location.requestForegroundPermissionsAsync();
  return permission.status === 'granted';
}

export async function getCurrentCoordinates(): Promise<LocationCoords> {
  const currentPosition = await Location.getCurrentPositionAsync({
    accuracy: Location.Accuracy.High,
  });

  return {
    latitude: currentPosition.coords.latitude,
    longitude: currentPosition.coords.longitude,
  };
}

export async function getFormattedAddress(location: LocationCoords): Promise<string> {
  const addresses = await Location.reverseGeocodeAsync(location);

  if (!addresses.length) {
    throw new Error('No address found for the current location.');
  }

  const address = addresses[0];
  const parts = [
    address.name,
    address.street,
    address.district,
    address.city,
    address.region,
    address.postalCode,
    address.country,
  ].filter(Boolean);

  if (!parts.length) {
    throw new Error('No address details were returned.');
  }

  return parts.join(', ');
}
