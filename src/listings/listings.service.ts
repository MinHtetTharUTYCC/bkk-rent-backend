import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { DatabaseService } from 'src/database/database.service';
import { GetPublicDto, ListingSortBy } from './dto/get-public.dto';
import { ListingsWhereBuilder } from './builders/listings-where.builder';
import { GeoFilterBuilder } from './builders/geo-filter.builder';
import { Prisma } from '@prisma/client';
import { GetDashboardDto } from './dto/get-dashboard-dto';
import { cursorPaginatedResponse, pagePaginatedResponse, successResponse } from 'src/common/responses/api-response';

const IMAGES_TO_TAKE = 4;
const SUGGESTED_LISTINGS_LIMIT = 10;
const SUGGESTED_LISTINGS_DISPLAY = 4;
const SUSPENDED_STATUS = 'SUSPENDED';
const AVAILABLE_STATUS = 'AVAILABLE';
const INACTIVE_STATUSES = ['EXPIRED', 'SUSPENDED', 'PENDING_PAYMENT'] as any[];

interface AgentInfo {
    id: string;
    agentStatus: string;
}

interface ListingWithFavorite {
    favorites?: Array<{ id: string }>;
}

@Injectable()
export class ListingsService {
    constructor(private readonly databaseService: DatabaseService) { }

    /** Base listing fields shared across all queries */
    private readonly baseListingFields = {
        id: true,
        listingCode: true,
        title: true,
        description: true,
        latitude: true,
        longitude: true,
        district: true,
        city: true,
        fullAddress: true,
        price: true,
        bedrooms: true,
        bathrooms: true,
        areaSqm: true,
        status: true,
        propertyType: true,
        type: true,
        amenities: true,
        listingHighlight: true,
        depositType: true,
        leaseDuration: true,
        rentPaymentType: true,
        views: true,
        renewedAt: true,
        listedAt: true,
        agentId: true,
    };

    /** Compact listing select for browse/list operations */
    private publicSelect = (userId?: string): Prisma.ListingSelect => ({
        ...this.baseListingFields,
        images: {
            take: IMAGES_TO_TAKE,
            select: { fileName: true },
            orderBy: { sortOrder: 'asc' }
        },
        ...(userId && {
            favorites: {
                where: { userId },
                select: { id: true }
            }
        }),
    });

    /** Detailed listing select for public detail view */
    private publicSelectDetails = (userId?: string): Prisma.ListingSelect => ({
        ...this.baseListingFields,
        images: {
            select: { fileName: true },
            orderBy: { sortOrder: 'asc' }
        },
        ...(userId && {
            favorites: {
                where: { userId },
                select: { id: true }
            }
        }),
        agent: {
            select: {
                id: true,
                isVerified: true,
                name: true,
                company: true,
                position: true,
                phone: true,
                email: true,
                lineId: true,
                avatarFile: true,
                averageRating: true,
            },
        }
    });

    /** Dashboard listing list select - optimized for dashboard view */
    private dashboardSelect: Prisma.ListingSelect = {
        id: true,
        title: true,
        listingCode: true,
        status: true,
        district: true,
        city: true,
        views: true,
        agentId: true,
        images: {
            take: 1,
            select: { fileName: true },
            orderBy: { sortOrder: "asc" },
        },
        _count: {
            select: { inquiries: true },
        },
        featuredListing: {
            select: { id: true }
        },
        listedAt: true,
    };

    /** Detailed dashboard listing select */
    private dashboardSelectDetails: Prisma.ListingSelect = {
        ...this.baseListingFields,
        images: {
            select: { fileName: true },
            orderBy: { sortOrder: 'asc' }
        },
        featuredListing: {
            select: { id: true }
        },
        _count: {
            select: { inquiries: true, favorites: true }
        }
    };


    /**
     * Verify agent status and authorization
     * Throws NotFoundException if agent not found, ForbiddenException if suspended
     */
    private async verifyAgentAuthorization(userId: string): Promise<AgentInfo> {
        const agent = await this.databaseService.agent.findUnique({
            where: { userId },
            select: { id: true, agentStatus: true },
        });

        if (!agent) {
            throw new NotFoundException("Agent not found");
        }

        if (agent.agentStatus === SUSPENDED_STATUS) {
            throw new ForbiddenException("Your account is suspended");
        }

        return agent;
    }

    /**
     * Map listing data with favorite status
     * Extracts favorites array and converts to isFavorited boolean
     */
    private mapListingWithFavorite<T extends ListingWithFavorite>(
        listing: T,
        userId?: string,
    ): Omit<T, 'favorites'> & { isFavorited: boolean } {
        const { favorites, ...rest } = listing;
        return {
            ...rest,
            isFavorited: userId ? (favorites?.length ?? 0) > 0 : false,
        } as any;
    }

    /**
     * Fetch public listing with optional suggested listings
     * Increments view count in transaction for consistency
     * Scores suggestions based on district, property type, price, and other factors
     * @param includeSuggestions - Whether to include suggested listings (default: true)
     */
    async getPublic(id: string, userId?: string, includeSuggestions = true) {
        const listing = await this.databaseService.listing.findUnique({
            where: { id, status: { notIn: INACTIVE_STATUSES } },
            select: this.publicSelectDetails(userId),
        });

        if (!listing) {
            throw new NotFoundException("Listing not found");
        }

        if (includeSuggestions) {
            // Batch view increment with suggested listings fetch for better latency
            const [, suggestedListings] = await this.databaseService.$transaction([
                this.databaseService.listing.update({
                    where: { id },
                    data: { views: { increment: 1 } },
                }),
                this.databaseService.listing.findMany({
                    where: {
                        id: { not: id },
                        status: AVAILABLE_STATUS,
                        district: listing.district, // Optimize: filter by district at DB level
                    },
                    select: this.publicSelect(userId),
                    orderBy: { listedAt: 'desc' },
                    take: SUGGESTED_LISTINGS_LIMIT,
                }),
            ]);

            const publicListing = this.mapListingWithFavorite(listing, userId);

            // Score and rank suggestions based on relevance
            const scored = suggestedListings
                .map((suggestion) => ({
                    ...this.mapListingWithFavorite(suggestion, userId),
                    score: this.calculateListingSimilarityScore(suggestion, listing),
                }))
                .sort((a, b) => b.score - a.score)
                .slice(0, SUGGESTED_LISTINGS_DISPLAY)
                .map(({ score, ...rest }) => rest);

            return successResponse({ publicListing, suggested: scored });
        }

        // Increment views without fetching suggestions
        await this.databaseService.listing.update({
            where: { id },
            data: { views: { increment: 1 } },
        });

        const publicListing = this.mapListingWithFavorite(listing, userId);
        return successResponse({ publicListing });
    }

    /**
     * Calculate similarity score between two listings
     * Higher scores indicate more similar listings
     */
    private calculateListingSimilarityScore(
        suggestion: any,
        listing: any,
    ): number {
        let score = 0;

        // Same district: highest priority
        if (suggestion.district === listing.district) score += 10;

        // Same property type
        if (suggestion.propertyType === listing.propertyType) score += 5;

        // Similar price range (±20%)
        const priceDiff = Math.abs(suggestion.price - listing.price) / listing.price;
        if (priceDiff <= 0.2) score += 8;
        else if (priceDiff <= 0.5) score += 4;

        // Same agent
        if (suggestion.agentId === listing.agentId) score += 3;

        // Same bedrooms
        if (suggestion.bedrooms === listing.bedrooms) score += 2;

        return score;
    }

    /**
     * Fetch suggested listings for a given listing
     * Used as separate API endpoint for progressive loading
     * Scores suggestions based on relevance metrics
     */
    async getSuggestions(id: string, userId?: string) {
        const listing = await this.databaseService.listing.findUnique({
            where: { id, status: { notIn: INACTIVE_STATUSES } },
            select: {
                district: true,
                agentId: true,
                price: true,
                bedrooms: true,
                propertyType: true,
            },
        });

        if (!listing) {
            throw new NotFoundException("Listing not found");
        }

        const suggestedListings = await this.databaseService.listing.findMany({
            where: {
                id: { not: id },
                status: AVAILABLE_STATUS,
                district: listing.district,
            },
            select: this.publicSelect(userId),
            orderBy: { listedAt: 'desc' },
            take: SUGGESTED_LISTINGS_LIMIT,
        });

        const scored = suggestedListings
            .map((suggestion) => ({
                ...this.mapListingWithFavorite(suggestion, userId),
                score: this.calculateListingSimilarityScore(suggestion, listing),
            }))
            .sort((a, b) => b.score - a.score)
            .slice(0, SUGGESTED_LISTINGS_DISPLAY)
            .map(({ score, ...rest }) => rest);

        return successResponse({ suggestions: scored });
    }

    /**
     * Fetch dashboard view of a specific listing
     * Requires agent authorization
     * Verifies listing ownership
     */
    async getDashboard(id: string, userId: string) {
        const agent = await this.verifyAgentAuthorization(userId);

        const listing = await this.databaseService.listing.findUnique({
            where: { id, agentId: agent.id },
            select: this.dashboardSelectDetails,
        });

        if (!listing) {
            throw new NotFoundException("Listing not found");
        }

        const { _count, featuredListing, ...dbListing } = listing;
        const dashboardListing = {
            ...dbListing,
            isFeatured: !!featuredListing?.id,
        };

        return successResponse({
            dashboardListing,
            inquiriesCount: _count.inquiries,
            savedCount: _count.favorites,
        });
    }

    /**
     * Browse public listings with cursor-based pagination
     * Supports filtering by location, price, property type, etc.
     * Orders by specified sort criteria
     */
    async browseListings(dto: GetPublicDto, userId?: string) {
        const { cursor, limit } = dto;
        const baseWhere = ListingsWhereBuilder.build(dto);
        const geoWhere = GeoFilterBuilder.build(dto);
        const where: Prisma.ListingWhereInput = {
            ...baseWhere,
            ...(geoWhere ?? {}),
            status: { notIn: INACTIVE_STATUSES }, // Ensure only active listings shown
        };

        const orderBy = this.getOrderBy(dto.sortBy);

        const listings = await this.databaseService.listing.findMany({
            where,
            cursor: cursor ? { id: cursor } : undefined,
            skip: cursor ? 1 : 0,
            take: limit + 1, // Fetch extra to determine hasNext
            orderBy,
            select: this.publicSelect(userId),
        });

        const items = listings
            .slice(0, limit)
            .map((listing) => this.mapListingWithFavorite(listing, userId));

        const hasNext = listings.length > limit;
        const nextCursor = hasNext ? (items[items.length - 1] as any)?.id : null;

        return cursorPaginatedResponse(items, { hasNext, nextCursor });
    }

    /**
     * Fetch dashboard listings for agent
     * Supports pagination, filtering by status, and search by title/code/description
     * Requires agent authorization
     */
    async getDashboardListings(dto: GetDashboardDto, userId: string) {
        const { page, pageSize, status, q } = dto;
        const agent = await this.verifyAgentAuthorization(userId);

        const where: Prisma.ListingWhereInput = {
            agentId: agent.id,
            ...(status && { status }),
            ...(q && {
                OR: [
                    { title: { contains: q, mode: 'insensitive' } },
                    { listingCode: { contains: q, mode: 'insensitive' } },
                    { description: { contains: q, mode: 'insensitive' } },
                ],
            }),
        };

        const skip = (page - 1) * pageSize;

        // Batch count and listings fetch for better latency
        const [totalCount, listings] = await this.databaseService.$transaction([
            this.databaseService.listing.count({ where }),
            this.databaseService.listing.findMany({
                where,
                select: this.dashboardSelect,
                skip,
                take: pageSize,
                orderBy: { listedAt: 'desc' }, // Explicit ordering for consistency
            }),
        ]);

        const items = listings.map(({ featuredListing, _count, ...listing }) => ({
            ...listing,
            inquiriesCount: _count.inquiries,
            isFeatured: !!featuredListing?.id,
        }));

        const totalPages = Math.ceil(totalCount / pageSize);

        return pagePaginatedResponse(items, {
            page,
            pageSize,
            totalCounts: totalCount,
            totalPages,
        });
    }

    /**
     * Determine sort order based on sort criteria
     * Defaults to newest listings
     */
    private getOrderBy(sortBy?: ListingSortBy): Prisma.ListingOrderByWithRelationInput {
        switch (sortBy) {
            case 'newest':
                return { listedAt: 'desc' };
            case 'low-to-high':
                return { price: 'asc' };
            case 'high-to-low':
                return { price: 'desc' };
            default:
                return { listedAt: 'desc' };
        }
    }
}
