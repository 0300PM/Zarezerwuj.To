import { TimeRange, formatDateTime, formatTime } from '../../../common/domain/time-range';
import { NotFoundException } from '../../../common/errors/domain.exception';
import { ActivityEntity } from '../../../entities/activity.entity';
import { BranchEntity } from '../../../entities/branch.entity';
import { UnitEntity } from '../../../entities/unit.entity';
import { UserIdentitySettingsEntity } from '../../../entities/user-identity-settings.entity';
import { AvailabilityService } from '../availability.service';
import { AvailabilityQueryDto } from '../dto/availability-query.dto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class BookingOptionsQuery {
  constructor(
    @InjectRepository(UserIdentitySettingsEntity)
    private readonly identities: Repository<UserIdentitySettingsEntity>,
    @InjectRepository(BranchEntity) private readonly branches: Repository<BranchEntity>,
    @InjectRepository(UnitEntity) private readonly unitsRepository: Repository<UnitEntity>,
    @InjectRepository(ActivityEntity) private readonly activitiesRepository: Repository<ActivityEntity>,
    private readonly availability: AvailabilityService,
  ) {}

  private async resolveIdentity(slug: string): Promise<UserIdentitySettingsEntity> {
    const identity = await this.identities.findOne({ where: { slug } });

    if (!identity) {
      throw new NotFoundException('identity.messages.not_found');
    }

    return identity;
  }

  async units(slug: string, branchPublicId: string) {
    const identity = await this.resolveIdentity(slug);
    const userId = identity.user_id;

    return this.unitsRepository
      .createQueryBuilder('unit')
      .innerJoin('unit.branch', 'branch')
      .where('unit.user_id = :userId', { userId })
      .andWhere('unit.is_active = true')
      .andWhere('branch.public_id = :branchPublicId', { branchPublicId })
      .andWhere('branch.user_id = :userId', { userId })
      .andWhere(
        (qb) =>
          `EXISTS (SELECT 1 FROM prices price INNER JOIN activities activity ON activity.id = price.activity_id WHERE price.unit_id = unit.id AND activity.is_active = true)`,
      )
      .orderBy('unit.name', 'ASC')
      .select(['unit.id', 'unit.public_id', 'unit.branch_id', 'unit.name'])
      .getMany();
  }

  async activities(slug: string, unitPublicId: string) {
    const identity = await this.resolveIdentity(slug);
    const userId = identity.user_id;

    const unit = await this.unitsRepository.findOne({ where: { user_id: userId, public_id: unitPublicId } });

    if (!unit) {
      throw new NotFoundException('unit.messages.not_found');
    }

    const rows = await this.activitiesRepository
      .createQueryBuilder('activity')
      .innerJoin('prices', 'price', 'price.activity_id = activity.id AND price.unit_id = :unitId', {
        unitId: unit.id,
      })
      .where('activity.is_active = true')
      .andWhere('activity.user_id = :userId', { userId })
      .orderBy('activity.name', 'ASC')
      .select([
        'activity.id',
        'activity.public_id',
        'activity.name',
        'activity.duration_minutes',
        'price.price AS price',
      ])
      .getRawMany();

    return rows.map((row) => ({
      id: row.activity_id,
      public_id: row.activity_public_id,
      name: row.activity_name,
      duration_minutes: row.activity_duration_minutes,
      price: row.price,
      currency_code: identity.default_currency_code,
    }));
  }

  async slots(
    slug: string,
    branchPublicId: string,
    unitPublicId: string,
    activityPublicId: string,
    date: string,
  ) {
    const identity = await this.resolveIdentity(slug);
    const userId = identity.user_id;

    const branch = await this.branches.findOne({ where: { user_id: userId, public_id: branchPublicId } });

    if (!branch) {
      throw new NotFoundException('branch.messages.not_found');
    }

    const unit = await this.unitsRepository.findOne({
      where: { user_id: userId, public_id: unitPublicId, branch_id: branch.id },
    });

    if (!unit) {
      throw new NotFoundException('unit.messages.not_found');
    }

    const activity = await this.activitiesRepository
      .createQueryBuilder('activity')
      .innerJoin('prices', 'price', 'price.activity_id = activity.id AND price.unit_id = :unitId', {
        unitId: unit.id,
      })
      .where('activity.user_id = :userId', { userId })
      .andWhere('activity.public_id = :activityPublicId', { activityPublicId })
      .getOne();

    if (!activity) {
      throw new NotFoundException('activity.messages.not_found');
    }

    const query = AvailabilityQueryDto.from(branch.id, unit.id, activity.id, date);
    const slots = await this.availability.getAvailableSlots(query);

    const items = slots.map((slot: TimeRange) => ({
      start: formatDateTime(slot.start()),
      end: formatDateTime(slot.end()),
      label: `${formatTime(slot.start())} - ${formatTime(slot.end())}`,
    }));

    return { items, is_empty: items.length === 0 };
  }
}
