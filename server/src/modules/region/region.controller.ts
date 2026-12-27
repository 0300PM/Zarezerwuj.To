import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { OnboardingGuard } from '../../common/guards/onboarding.guard';
import { UserEntity } from '../../entities/user.entity';
import { RegionStatusPayloadDto } from './dto/region.dto';
import { RegionService } from './region.service';
import { Body, Controller, DefaultValuePipe, Get, ParseIntPipe, Patch, Query, UseGuards } from '@nestjs/common';

@Controller('api/region')
@UseGuards(AuthGuard, OnboardingGuard)
export class RegionController {
  constructor(private readonly service: RegionService) {}

  @Get('countries')
  countries(@CurrentUser() user: UserEntity, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.service.countryPage(user, page);
  }

  @Patch('countries/status')
  async countryStatus(@CurrentUser() user: UserEntity, @Body() body: RegionStatusPayloadDto) {
    const affected = await this.service.updateCountryStatus(
      user,
      body.scope,
      body.is_active,
      body.country_ids ?? [],
    );

    return { affected };
  }

  @Get('languages')
  languages(@CurrentUser() user: UserEntity, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.service.languagePage(user, page);
  }

  @Patch('languages/status')
  async languageStatus(@CurrentUser() user: UserEntity, @Body() body: RegionStatusPayloadDto) {
    const affected = await this.service.updateLanguageStatus(
      user,
      body.scope,
      body.is_active,
      body.language_ids ?? [],
    );

    return { affected };
  }

  @Get('currencies')
  currencies(@CurrentUser() user: UserEntity, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.service.currencyPage(user, page);
  }

  @Patch('currencies/status')
  async currencyStatus(@CurrentUser() user: UserEntity, @Body() body: RegionStatusPayloadDto) {
    const affected = await this.service.updateCurrencyStatus(
      user,
      body.scope,
      body.is_active,
      body.currency_ids ?? [],
    );

    return { affected };
  }
}
