import { Controller, Get, Param, Query, UseGuards } from '@nestjs/common';
import { GetPublicDto } from './dto/get-public.dto';
import { ListingsService } from './listings.service';
import { OptionalAuthGuard } from 'src/auth/guards/optional-auth.guard';
import * as authInterface from 'src/auth/interfaces/auth.interface';
import { ReqUser } from 'src/auth/decorators/req-user.decorator';
import { GetDashboardDto } from './dto/get-dashboard-dto';
import { Auth } from 'src/auth/decorators/auth.decorator';

@Controller('listings')
export class ListingsController {
    constructor(private listingsService: ListingsService) { }

    @Get(':id/public')
    @UseGuards(OptionalAuthGuard)
    getPublic(
        @ReqUser() user: authInterface.RequestUser,
        @Param('id') id: string,
        @Query('includeSuggestions') includeSuggestions?: string,
    ) {
        return this.listingsService.getPublic(id, user?.sub, includeSuggestions !== 'false');
    }

    @Get(':id/suggestions')
    @UseGuards(OptionalAuthGuard)
    getSuggestions(
        @ReqUser() user: authInterface.RequestUser,
        @Param('id') id: string,
    ) {
        return this.listingsService.getSuggestions(id, user?.sub);
    }

    @Get(':id/dashboard')
    @Auth('AGENT')
    getDashboard(@ReqUser() user: authInterface.RequestUser, @Param('id') id: string) {
        return this.listingsService.getDashboard(id, user?.sub);
    }

    @Get('browse')
    @UseGuards(OptionalAuthGuard)
    browse(@ReqUser() user: authInterface.RequestUser, @Query() dto: GetPublicDto) {
        return this.listingsService.browseListings(dto, user?.sub);
    }

    @Auth('AGENT')
    @Get('dashboard-list')
    getDashboardList(@ReqUser() user: authInterface.RequestUser, @Query() dto: GetDashboardDto) {
        return this.listingsService.getDashboardListings(dto, user.sub);
    }
}
