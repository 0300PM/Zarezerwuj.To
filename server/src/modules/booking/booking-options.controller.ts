import { Controller, Get, Query } from '@nestjs/common';
import { BookingOptionsQuery } from './queries/booking-options.query';

@Controller('api/booking-options')
export class BookingOptionsController {
  constructor(private readonly query: BookingOptionsQuery) {}

  @Get('units')
  async units(@Query('slug') slug: string, @Query('branch_public_id') branchPublicId: string) {
    return { data: await this.query.units(slug, branchPublicId) };
  }

  @Get('activities')
  async activities(@Query('slug') slug: string, @Query('unit_public_id') unitPublicId: string) {
    return { data: await this.query.activities(slug, unitPublicId) };
  }

  @Get('slots')
  async slots(
    @Query('slug') slug: string,
    @Query('branch_public_id') branchPublicId: string,
    @Query('unit_public_id') unitPublicId: string,
    @Query('activity_public_id') activityPublicId: string,
    @Query('date') date: string,
  ) {
    return {
      data: await this.query.slots(slug, branchPublicId, unitPublicId, activityPublicId, date),
    };
  }
}
