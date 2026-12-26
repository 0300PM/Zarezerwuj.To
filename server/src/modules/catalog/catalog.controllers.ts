import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { BookingModeGuard } from '../../common/guards/booking-mode.guard';
import { OnboardingGuard } from '../../common/guards/onboarding.guard';
import { UserEntity } from '../../entities/user.entity';
import { ActivityService } from './activity.service';
import { BranchService } from './branch.service';
import { ActivityPayloadDto } from './dto/activity.dto';
import { BranchPayloadDto } from './dto/branch.dto';
import { PricePayloadDto } from './dto/price.dto';
import { PropertyPayloadDto } from './dto/property.dto';
import { UnitPayloadDto } from './dto/unit.dto';
import { PriceService } from './price.service';
import { PropertyService } from './property.service';
import { RecurringTimeOffPayload, TimeOffPayload, UnitService, WorkingHourPayload } from './unit.service';

const servicesGuard = {
  provide: 'CATALOG_SERVICES_MODE_GUARD',
  useFactory: () => new BookingModeGuard('services'),
};

const propertiesGuard = {
  provide: 'CATALOG_PROPERTIES_MODE_GUARD',
  useFactory: () => new BookingModeGuard('properties'),
};

@Controller('api/activities')
@UseGuards(AuthGuard, OnboardingGuard)
export class ActivityController {
  constructor(private readonly service: ActivityService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    return this.service.list(user, Number(page));
  }

  @Post()
  create(@CurrentUser() user: UserEntity, @Body() body: ActivityPayloadDto) {
    return this.service.create(user, body);
  }

  @Get(':publicId')
  detail(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.findOwned(user, publicId).then((activity) => this.service.serialize(activity));
  }

  @Patch(':publicId')
  update(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string, @Body() body: ActivityPayloadDto) {
    return this.service.update(user, publicId, body);
  }

  @Delete(':publicId')
  destroy(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.remove(user, publicId).then(() => ({ message: 'Activity deleted.' }));
  }
}

@Controller('api/branches')
@UseGuards(AuthGuard, OnboardingGuard)
export class BranchController {
  constructor(private readonly service: BranchService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    return this.service.list(user, Number(page));
  }

  @Post()
  create(@CurrentUser() user: UserEntity, @Body() body: BranchPayloadDto) {
    return this.service.create(user, body);
  }

  @Get(':publicId')
  detail(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.findOwned(user, publicId).then((branch) => this.service.serialize(branch));
  }

  @Patch(':publicId')
  update(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string, @Body() body: BranchPayloadDto) {
    return this.service.update(user, publicId, body);
  }

  @Delete(':publicId')
  destroy(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.remove(user, publicId).then(() => ({ message: 'Branch deleted.' }));
  }
}

@Controller('api/units')
@UseGuards(AuthGuard, OnboardingGuard)
export class UnitController {
  constructor(private readonly service: UnitService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    return this.service.list(user, Number(page));
  }

  @Post()
  create(@CurrentUser() user: UserEntity, @Body() body: UnitPayloadDto) {
    return this.service.create(user, body);
  }

  @Get(':publicId')
  detail(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.detail(user, publicId);
  }

  @Patch(':publicId')
  update(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string, @Body() body: UnitPayloadDto) {
    return this.service.update(user, publicId, body);
  }

  @Delete(':publicId')
  destroy(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.remove(user, publicId).then(() => ({ message: 'Unit deleted.' }));
  }

  @Put(':publicId/working-hours')
  replaceWorkingHours(
    @CurrentUser() user: UserEntity,
    @Param('publicId') publicId: string,
    @Body() body: { days: WorkingHourPayload[] },
  ) {
    return this.service.replaceWorkingHours(user, publicId, body.days ?? []);
  }

  @Put(':publicId/recurring-time-offs')
  replaceRecurringTimeOffs(
    @CurrentUser() user: UserEntity,
    @Param('publicId') publicId: string,
    @Body() body: { days: RecurringTimeOffPayload[] },
  ) {
    return this.service.replaceRecurringTimeOffs(user, publicId, body.days ?? []);
  }

  @Put(':publicId/time-offs')
  replaceTimeOffs(
    @CurrentUser() user: UserEntity,
    @Param('publicId') publicId: string,
    @Body() body: { items: TimeOffPayload[] },
  ) {
    return this.service.replaceTimeOffs(user, publicId, body.items ?? []);
  }
}

@Controller('api/prices')
@UseGuards(AuthGuard, OnboardingGuard)
export class PriceController {
  constructor(private readonly service: PriceService) {}

  @Get()
  page(@CurrentUser() user: UserEntity) {
    return this.service.page(user);
  }

  @Post()
  create(@CurrentUser() user: UserEntity, @Body() body: PricePayloadDto) {
    return this.service.create(user, body);
  }

  @Patch(':id')
  update(@CurrentUser() user: UserEntity, @Param('id') id: string, @Body() body: { price: string }) {
    return this.service.update(user, Number(id), body.price);
  }

  @Delete(':id')
  destroy(@CurrentUser() user: UserEntity, @Param('id') id: string) {
    return this.service.remove(user, Number(id)).then(() => ({ message: 'Price deleted.' }));
  }
}

@Controller('api/properties')
@UseGuards(AuthGuard, OnboardingGuard)
export class PropertyController {
  constructor(private readonly service: PropertyService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    return this.service.list(user, Number(page));
  }

  @Post()
  create(@CurrentUser() user: UserEntity, @Body() body: PropertyPayloadDto) {
    return this.service.create(user, body);
  }

  @Get(':publicId')
  detail(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.findOwned(user, publicId).then((property) => this.service.serialize(property));
  }

  @Patch(':publicId')
  update(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string, @Body() body: PropertyPayloadDto) {
    return this.service.update(user, publicId, body);
  }

  @Delete(':publicId')
  destroy(@CurrentUser() user: UserEntity, @Param('publicId') publicId: string) {
    return this.service.remove(user, publicId).then(() => ({ message: 'Property deleted.' }));
  }
}

export const CATALOG_GUARDS = [servicesGuard, propertiesGuard];
