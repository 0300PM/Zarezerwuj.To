import { Body, Controller, Get, Patch, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { OnboardingGuard } from '../../common/guards/onboarding.guard';
import { UserEntity } from '../../entities/user.entity';
import { RegionScope, RegionService } from './region.service';

interface StatusPayload {
  scope: RegionScope;
  is_active: boolean;
  country_ids?: number[];
  language_ids?: number[];
  currency_ids?: number[];
}

@Controller('api/region')
@UseGuards(AuthGuard, OnboardingGuard)
export class RegionController {
  constructor(private readonly service: RegionService) {}

  @Get('countries')
  countries(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    return this.service.countryPage(user, Number(page));
  }

  @Patch('countries/status')
  async countryStatus(@CurrentUser() user: UserEntity, @Body() body: StatusPayload) {
    const affected = await this.service.updateCountryStatus(
      user,
      body.scope,
      body.is_active,
      body.country_ids ?? [],
    );

    return { affected };
  }

  @Get('languages')
  languages(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    return this.service.languagePage(user, Number(page));
  }

  @Patch('languages/status')
  async languageStatus(@CurrentUser() user: UserEntity, @Body() body: StatusPayload) {
    const affected = await this.service.updateLanguageStatus(
      user,
      body.scope,
      body.is_active,
      body.language_ids ?? [],
    );

    return { affected };
  }

  @Get('currencies')
  currencies(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    return this.service.currencyPage(user, Number(page));
  }

  @Patch('currencies/status')
  async currencyStatus(@CurrentUser() user: UserEntity, @Body() body: StatusPayload) {
    const affected = await this.service.updateCurrencyStatus(
      user,
      body.scope,
      body.is_active,
      body.currency_ids ?? [],
    );

    return { affected };
  }
}
