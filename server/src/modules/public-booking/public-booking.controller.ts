import { Body, Controller, Get, Param, Post, Res } from '@nestjs/common';
import { Response } from 'express';
import { CreateBookingData } from '../booking/dto/create-booking.data';
import { PublicBookingService } from './public-booking.service';

interface PublicBookingPayload {
  branch_public_id: string;
  unit_public_id: string;
  activity_public_id: string;
  starts_at: string;
  note?: string | null;
  customer: {
    first_name: string;
    last_name: string;
    email: string;
    phone_code: string;
    phone: string;
  };
}

@Controller('api/public-booking')
export class PublicBookingController {
  constructor(private readonly service: PublicBookingService) {}

  @Get(':slug')
  page(@Param('slug') slug: string) {
    return this.service.getPage(slug);
  }

  @Post(':slug/bookings')
  async create(@Param('slug') slug: string, @Body() body: PublicBookingPayload) {
    const branchId = await this.service.resolveBranchId(slug, body.branch_public_id);
    const unitId = await this.service.resolveUnitId(slug, body.unit_public_id, branchId);
    const activityId = await this.service.resolveActivityId(slug, body.activity_public_id);

    const data = CreateBookingData.from(
      branchId,
      unitId,
      activityId,
      body.starts_at,
      {
        firstName: body.customer.first_name,
        lastName: body.customer.last_name,
        email: body.customer.email,
        phoneCode: body.customer.phone_code,
        phone: body.customer.phone,
      },
      body.note ?? null,
    );

    const booking = await this.service.create(slug, data);

    return { public_token: booking.public_token };
  }

  @Get(':slug/booking/:token')
  detail(@Param('slug') slug: string, @Param('token') token: string) {
    return this.service.getDetail(slug, token);
  }

  @Get(':slug/booking/:token/calendar.ics')
  async calendar(
    @Param('slug') slug: string,
    @Param('token') token: string,
    @Res() response: Response,
  ) {
    const booking = await this.service.getDetail(slug, token);
    const content = this.service.buildCalendar({
      public_token: booking.public_token,
      starts_at: new Date(booking.starts_at),
      ends_at: new Date(booking.ends_at),
      created_at: new Date(),
      activity: booking.activity,
      branch: booking.branch,
    });

    response.setHeader('Content-Type', 'text/calendar; charset=UTF-8');
    response.setHeader('Content-Disposition', `attachment; filename="booking-${booking.public_token}.ics"`);

    return response.send(content);
  }
}
