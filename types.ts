
export type TravelMode = 'walk' | 'bike' | 'subway' | 'car' | 'ev' | 'combo';

export interface RouteOption {
  id: string;
  mode: TravelMode;
  distanceKm: number;
  timeMin: number;
  co2Grams: number;
  isBest: boolean;
  isCombo?: boolean;
  primaryMode?: TravelMode;
  legs?: Array<{
    mode: TravelMode;
    distanceKm: number;
    timeMin: number;
  }>;
}

export interface TrafficReport {
  level: 'Low' | 'Moderate' | 'Heavy';
  description: string;
  ecoInsight: string;
  estimatedDelay: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface RoutePathData {
  points: Point[];
  center: { lat: number; lng: number };
}
