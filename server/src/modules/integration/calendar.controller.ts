import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { UserEntity } from '../../entities/user.entity';
import { AuthService } from '../auth/auth.service';
import { CalendarService } from './calendar.service';
import { SelectCalendarPayloadDto } from './dto/calendar.dto';
import { Body, Controller, Get, Param, ParseIntPipe, Post, Query, Res, UseGuards } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Response } from 'express';

const CALENDAR_SCOPES = ['https://www.googleapis.com/auth/calendar'];

@Controller('api/integrations/calendar')
@UseGuards(AuthGuard)
export class CalendarController {
  constructor(
    private readonly service: CalendarService,
    private readonly auth: AuthService,
    private readonly config: ConfigService,
  ) {}

  @Get()
  page(@CurrentUser() user: UserEntity) {
    return this.service.page(user);
  }

  @Get('google')
  redirect(@Res() response: Response) {
    const url = this.auth.buildAuthUrl(
      this.config.get<string>('google.calendarRedirectUri') as string,
      CALENDAR_SCOPES,
    );

    return response.redirect(url);
  }

  @Get('google/callback')
  async callback(
    @CurrentUser() user: UserEntity,
    @Query('code') code: string,
    @Res() response: Response,
  ) {
    const profile = await this.auth.exchangeCode(
      this.config.get<string>('google.calendarRedirectUri') as string,
      code,
    );

    await this.service.connect(user, {
      accessToken: profile.accessToken ?? '',
      refreshToken: profile.refreshToken,
      expiresIn: profile.expiresIn,
      email: profile.email,
      name: profile.name,
      providerAccountId: profile.providerUserId,
      scopes: null,
      meta: { connected_via: 'google_calendar_oauth' },
    });

    return response.redirect(`${this.config.get<string>('frontendUrl') as string}/integrations/calendar`);
  }

  @Post(':integrationId/select')
  select(
    @CurrentUser() user: UserEntity,
    @Param('integrationId', ParseIntPipe) integrationId: number,
    @Body() body: SelectCalendarPayloadDto,
  ) {
    return this.service.selectCalendar(user, integrationId, body.calendar_id);
  }
}
