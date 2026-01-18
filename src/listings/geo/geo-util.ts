export type BoundingBox = {
    minLat: number;
    maxLat: number;
    minLng: number;
    maxLng: number;
};

// TTTU
export function getBoundingBox(lat: number, lng: number, radiusKm: number): BoundingBox {
    const latDelta = radiusKm / 111; //round km to degree conversion
    const lngDelta = radiusKm / (111 * Math.cos((lat * Math.PI) / 180));

    return {
        minLat: lat - latDelta,
        maxLat: lat + latDelta,
        minLng: lng - lngDelta,
        maxLng: lng + lngDelta,
    };
}

export function getBoundingBoxForLine(
    stations: { lat: number; lng: number }[],
    radiusKm: number,
): BoundingBox[] {
    if (!stations.length || radiusKm <= 0) return [];

    return stations.map(({ lat, lng }) =>
        getBoundingBox(lat, lng, radiusKm),
    );
}

// TTTU
export function calculateDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
    const R = 6371e3; //Earth radius in meters
    const φ1 = (lat1 * Math.PI) / 180;
    const φ2 = (lat2 * Math.PI) / 180;
    const Δφ = ((lat2 - lat1) * Math.PI) / 180;
    const Δλ = ((lng2 - lng1) * Math.PI) / 180;

    const a =
        Math.sin(Δφ / 2) * Math.sin(Δφ / 2) +
        Math.cos(φ1) * Math.cos(φ2) * Math.sin(Δλ / 2) * Math.sin(Δλ / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));

    return R * c; // Distance in meters
}
