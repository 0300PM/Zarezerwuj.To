import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { OnboardingGuard } from '../../common/guards/onboarding.guard';
import { ServiceModeGuard } from '../../common/guards/service-mode.guard';
import { UserEntity } from '../../entities/user.entity';
import { ActivityService } from './activity.service';
import { BranchService } from './branch.service';
import { ActivityPayloadDto } from './dto/activity.dto';
import { BranchPayloadDto } from './dto/branch.dto';
import { PricePayloadDto, PriceUpdatePayloadDto } from './dto/price.dto';
import { PropertyPayloadDto } from './dto/property.dto';
import { RecurringTimeOffsPayloadDto, TimeOffsPayloadDto, WorkingHoursPayloadDto } from './dto/unit-schedule.dto';
import { UnitPayloadDto } from './dto/unit.dto';
import { PriceService } from './price.service';
import { PropertyService } from './property.service';
import { UnitService } from './unit.service';
import { Body, Controller, DefaultValuePipe, Delete, Get, Param, ParseIntPipe, Patch, Post, Put, Query, UseGuards } from '@nestjs/common';

@Controller('api/activities')
@UseGuards(AuthGuard, OnboardingGuard, ServiceModeGuard.forMode('services'))
export class ActivityController {
  constructor(private readonly service: ActivityService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.service.list(user, page);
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
    return this.service.remove(user, publicId).then(() => ({ message: 'activity.messages.deleted' }));
  }
}

@Controller('api/branches')
@UseGuards(AuthGuard, OnboardingGuard, ServiceModeGuard.forMode('services'))
export class BranchController {
  constructor(private readonly service: BranchService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.service.list(user, page);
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
    return this.service.remove(user, publicId).then(() => ({ message: 'branch.messages.deleted' }));
  }
}

@Controller('api/units')
@UseGuards(AuthGuard, OnboardingGuard, ServiceModeGuard.forMode('services'))
export class UnitController {
  constructor(private readonly service: UnitService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.service.list(user, page);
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
    return this.service.remove(user, publicId).then(() => ({ message: 'unit.messages.deleted' }));
  }

  @Put(':publicId/working-hours')
  replaceWorkingHours(
    @CurrentUser() user: UserEntity,
    @Param('publicId') publicId: string,
    @Body() body: WorkingHoursPayloadDto,
  ) {
    return this.service.replaceWorkingHours(user, publicId, body.days ?? []);
  }

  @Put(':publicId/recurring-time-offs')
  replaceRecurringTimeOffs(
    @CurrentUser() user: UserEntity,
    @Param('publicId') publicId: string,
    @Body() body: RecurringTimeOffsPayloadDto,
  ) {
    return this.service.replaceRecurringTimeOffs(user, publicId, body.days ?? []);
  }

  @Put(':publicId/time-offs')
  replaceTimeOffs(
    @CurrentUser() user: UserEntity,
    @Param('publicId') publicId: string,
    @Body() body: TimeOffsPayloadDto,
  ) {
    return this.service.replaceTimeOffs(user, publicId, body.items ?? []);
  }
}

@Controller('api/prices')
@UseGuards(AuthGuard, OnboardingGuard, ServiceModeGuard.forMode('services'))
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
  update(@CurrentUser() user: UserEntity, @Param('id', ParseIntPipe) id: number, @Body() body: PriceUpdatePayloadDto) {
    return this.service.update(user, id, body.price);
  }

  @Delete(':id')
  destroy(@CurrentUser() user: UserEntity, @Param('id', ParseIntPipe) id: number) {
    return this.service.remove(user, id).then(() => ({ message: 'price.messages.deleted' }));
  }
}

@Controller('api/properties')
@UseGuards(AuthGuard, OnboardingGuard, ServiceModeGuard.forMode('properties'))
export class PropertyController {
  constructor(private readonly service: PropertyService) {}

  @Get()
  index(@CurrentUser() user: UserEntity, @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number) {
    return this.service.list(user, page);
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
    return this.service.remove(user, publicId).then(() => ({ message: 'property.messages.deleted' }));
  }
}
