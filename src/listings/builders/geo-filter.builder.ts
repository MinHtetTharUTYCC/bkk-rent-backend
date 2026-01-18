
import {
    BTS_Sukhumvit_Line_Stations,
    BTS_Silom_Line_Stations,
    BTS_Gold_Line_Stations,
    MRT_Blue_Line_Stations,
    MRT_Purple_Line_Stations,
    MRT_Yellow_Line_Stations,
    MRT_Pink_Line_Stations,
} from '../constants/transit-lines';
import { BoundingBox, getBoundingBox, getBoundingBoxForLine } from '../geo/geo-util';
import { GetPublicDto } from '../dto/get-public.dto';
import { Prisma } from '@prisma/client';

export class GeoFilterBuilder {
    static build(dto: GetPublicDto): Prisma.ListingWhereInput | undefined {
        // ---- BTS ----
        if (dto.nearBTSEnabled && dto.btsLine && dto.btsRadius) {
            const stations = this.getBtsStations(dto.btsLine);

            if (dto.btsStation) {
                const station = stations.find(s => s.id === dto.btsStation);
                if (!station) return;

                const bbox = getBoundingBox(
                    station.coordinates.lat,
                    station.coordinates.lng,
                    dto.btsRadius,
                );

                return this.bboxToWhere(bbox);
            }

            const bboxes = getBoundingBoxForLine(
                stations.map(s => s.coordinates),
                dto.btsRadius,
            );

            return this.multiBBoxToWhere(bboxes);
        }

        // ---- MRT ----
        if (dto.nearMRTEnabled && dto.mrtLine && dto.mrtRadius) {
            const stations = this.getMrtStations(dto.mrtLine);

            if (dto.mrtStation) {
                const station = stations.find(s => s.id === dto.mrtStation);
                if (!station) return;

                const bbox = getBoundingBox(
                    station.coordinates.lat,
                    station.coordinates.lng,
                    dto.mrtRadius,
                );

                return this.bboxToWhere(bbox);
            }

            const bboxes = getBoundingBoxForLine(
                stations.map(s => s.coordinates),
                dto.mrtRadius,
            );

            return this.multiBBoxToWhere(bboxes);
        }

        return;
    }

    private static bboxToWhere(bbox: BoundingBox) {
        return {
            latitude: { gte: bbox.minLat, lte: bbox.maxLat },
            longitude: { gte: bbox.minLng, lte: bbox.maxLng },
        };
    }

    private static multiBBoxToWhere(bboxes: BoundingBox[]) {
        return {
            OR: bboxes.map(b => ({
                latitude: { gte: b.minLat, lte: b.maxLat },
                longitude: { gte: b.minLng, lte: b.maxLng },
            })),
        };
    }

    private static getBtsStations(line: string) {
        switch (line) {
            case 'bts_sukhumvit':
                return BTS_Sukhumvit_Line_Stations;
            case 'bts_silom':
                return BTS_Silom_Line_Stations;
            case 'bts_gold':
                return BTS_Gold_Line_Stations;
            default:
                return [];
        }
    }

    private static getMrtStations(line: string) {
        switch (line) {
            case 'mrt_blue':
                return MRT_Blue_Line_Stations;
            case 'mrt_purple':
                return MRT_Purple_Line_Stations;
            case 'mrt_yellow':
                return MRT_Yellow_Line_Stations;
            case 'mrt_pink':
                return MRT_Pink_Line_Stations;
            default:
                return [];
        }
    }
}
