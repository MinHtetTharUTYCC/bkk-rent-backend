export interface ApiResponse<T> {
    success: boolean;
    message: string;
    data: T;
}

export interface CursorPaginationMeta {
    type: 'cursor';
    hasNext: boolean;
    nextCursor: string | null;
}

export interface PagePaginationMeta {
    type: 'page';
    page: number;
    pageSize: number;
    totalCounts: number;
    totalPages: number;
}

export type PaginationData = CursorPaginationMeta | PagePaginationMeta;

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
    meta: PaginationData;
}

export function successResponse<T>(
    data: T,
    message = 'Success',
): ApiResponse<T> {
    return {
        success: true,
        message,
        data,
    };
}

export function cursorPaginatedResponse<T>(
    data: T[],
    meta: Omit<CursorPaginationMeta, 'type'>,
    message = "Success"
): PaginatedResponse<T> {
    return {
        success: true,
        message,
        data,
        meta: {
            type: 'cursor',
            ...meta,
        },
    }
}

export function pagePaginatedResponse<T>(
    data: T[],
    meta: Omit<PagePaginationMeta, 'type'>,
    message = "Success"
): PaginatedResponse<T> {
    return {
        success: true,
        message,
        data,
        meta: {
            type: 'page',
            ...meta,
        },
    }
}