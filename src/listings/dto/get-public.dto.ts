import { DepositType, LeaseDuration, ListingHighlight, PropertyType, RentPaymentType } from "@prisma/client";

import {
    IsArray,
    IsBoolean,
    IsEnum,
    IsNumber,
    IsOptional,
    IsString,
    Max,
    Min,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

export class GetPublicDto {

    @IsOptional()
    @Transform(({ value }) => value.split(','))
    @IsArray()
    @IsEnum(PropertyType, { each: true })
    types?: PropertyType[];

    @IsOptional()
    @Transform(({ value }) => value.split(','))
    @IsArray()
    @IsString({ each: true })
    amenities?: string[];

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    numBedRooms?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    numBathRooms?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    minPrice?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    maxPrice?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    minAreaSqm?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    maxAreaSqm?: number;

    // enum
    @IsOptional()
    @IsEnum(ListingHighlight)
    listingHighlight?: ListingHighlight;

    @IsOptional()
    @IsEnum(DepositType)
    depositType?: DepositType;

    @IsOptional()
    @IsEnum(LeaseDuration)
    leaseDuration?: LeaseDuration;

    @IsOptional()
    @IsEnum(RentPaymentType)
    rentPaymentType?: RentPaymentType;

    // location
    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    lat?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    lng?: number;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    @Max(50)
    radius?: number;

    @IsOptional()
    @IsString()
    line?: string;

    @IsOptional()
    @IsString()
    station?: string;

    @IsOptional()
    @IsString()
    district?: string;

    @IsOptional()
    @IsString()
    city?: string;

    nearBTSEnabled?: boolean;
    btsLine?: string;
    btsStation?: string;
    btsRadius?: number;

    nearMRTEnabled?: boolean;
    mrtLine?: string;
    mrtStation?: string;
    mrtRadius?: number;

    @IsOptional()
    @IsString()
    cursor?: string;

    @Type(() => Number)
    @IsNumber()
    @Max(20)
    limit: number = 10;

    @IsOptional()
    @IsString()
    q?: string;

    @IsOptional()
    sortBy?: ListingSortBy;
}

export type ListingSortBy = 'newest' | 'low-to-high' | 'high-to-low';
