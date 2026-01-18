import { ListingStatus } from "@prisma/client";
import { Type } from "class-transformer";
import { IsEnum, IsNumber, IsOptional, IsString, Max, Min } from "class-validator";

export class GetDashboardDto {
    @Type(() => Number)
    @IsNumber()
    @Min(1)
    page: number = 1;

    @Type(() => Number)
    @IsNumber()
    @Max(20)
    pageSize: number = 10;

    @IsOptional()
    @IsEnum(ListingStatus)
    status?: ListingStatus;

    @IsOptional()
    @IsString()
    q?: string;

}