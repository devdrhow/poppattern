import raw from "../data/app-data.json";
import type { AppData, CityRecord } from "../types";

export const appData = raw as AppData;
export const cities: CityRecord[] = appData.cities;
export const nation = appData.us;

export function getCity(id: string | undefined): CityRecord | undefined {
  if (!id) return undefined;
  return cities.find((city) => city.id === id);
}

export function pilotCity(): CityRecord | undefined {
  return cities.find((city) => city.pilot);
}
