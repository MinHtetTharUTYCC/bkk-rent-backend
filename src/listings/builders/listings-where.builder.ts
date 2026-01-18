import { Prisma } from "@prisma/client";
import { GetPublicDto } from "../dto/get-public.dto";

export class ListingsWhereBuilder {
    static build(dto: GetPublicDto): Prisma.ListingWhereInput {
        return {
            status: 'AVAILABLE',

            ...(dto.listingHighlight && { listingHighlight: dto.listingHighlight }),
            ...(dto.depositType && { depositType: dto.depositType }),
            ...(dto.leaseDuration && { leaseDuration: dto.leaseDuration }),
            ...(dto.rentPaymentType && { rentPaymentType: dto.rentPaymentType }),

            ...(dto.numBedRooms && { bedrooms: dto.numBedRooms }),
            ...(dto.numBathRooms && { bathrooms: dto.numBathRooms }),

            ...(dto.minPrice && { price: { gte: dto.minPrice } }),
            ...(dto.maxPrice && {
                price: { lte: dto.maxPrice, ...(dto.minPrice && { gte: dto.minPrice }) },
            }),

            ...(dto.minAreaSqm && { areaSqm: { gte: dto.minAreaSqm } }),
            ...(dto.maxAreaSqm && {
                areaSqm: {
                    lte: dto.maxAreaSqm,
                    ...(dto.minAreaSqm && { gte: dto.minAreaSqm }),
                },
            }),

            ...(dto.types?.length && { propertyType: { in: dto.types } }),
            ...(dto.amenities?.length && {
                amenities: { hasSome: dto.amenities },
            }),

            ...(dto.city && {
                city: { contains: dto.city, mode: 'insensitive' },
            }),

            ...(dto.district && {
                district: { contains: dto.district, mode: 'insensitive' },
            }),

            ...(dto.q && {
                OR: [
                    { title: { contains: dto.q, mode: 'insensitive' } },
                    { description: { contains: dto.q, mode: 'insensitive' } },
                    { listingCode: { contains: dto.q, mode: 'insensitive' } },
                ],
            }),
        };
    }
}
