import { Controller, Get, Query } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotFoundException } from '../../common/errors/domain.exception';
import { CountryEntity } from '../../entities/country.entity';

@Controller('api/branch-options')
export class BranchOptionsController {
  constructor(@InjectRepository(CountryEntity) private readonly countries: Repository<CountryEntity>) {}

  @Get('timezones')
  async timezones(@Query('country_code') countryCode: string) {
    const country = await this.countries.findOne({
      where: { iso_alpha2: (countryCode ?? '').toUpperCase(), is_active: true },
      relations: ['timezones'],
    });

    if (!country) {
      throw new NotFoundException('region/country.messages.not_found');
    }

    const data = (country.timezones ?? [])
      .slice()
      .sort((left, right) => left.name.localeCompare(right.name))
      .map((timezone) => ({
        value: timezone.name,
        label: `${timezone.name} (${this.offsetLabel(timezone.name)})`,
      }));

    return { data };
  }

  private offsetLabel(timezone: string): string {
    const now = new Date();
    const formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: timezone,
      timeZoneName: 'shortOffset',
    });

    const part = formatter.formatToParts(now).find((item) => item.type === 'timeZoneName');
    const value = (part?.value ?? 'UTC').replace('GMT', 'UTC');

    return value === 'UTC' ? 'UTC+00:00' : value.replace(/^UTC([+-]\d)$/, 'UTC$1:00');
  }
}
