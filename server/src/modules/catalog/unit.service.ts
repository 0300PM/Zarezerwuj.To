import { ValidationException } from '../../common/errors/domain.exception';
import { RecurringTimeOffEntity } from '../../entities/recurring-time-off.entity';
import { TimeOffEntity } from '../../entities/time-off.entity';
import { UnitEntity } from '../../entities/unit.entity';
import { UserEntity } from '../../entities/user.entity';
import { WorkingHourEntity } from '../../entities/working-hour.entity';
import { UnitPayloadDto } from './dto/unit.dto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';

const MAX_UNITS_PER_USER = 50;

export interface WorkingHourPayload {
  day_of_week: number;
  start_time: string;
  end_time: string;
  is_active: boolean;
}

export interface RecurringTimeOffPayload {
  day_of_week: number;
  start_time: string;
  end_time: string;
  reason?: string | null;
  is_active: boolean;
  valid_from?: string | null;
  valid_until?: string | null;
}

export interface TimeOffPayload {
  starts_at: string;
  ends_at: string;
  reason?: string | null;
}

@Injectable()
export class UnitService {
  constructor(
    @InjectRepository(UnitEntity) private readonly units: Repository<UnitEntity>,
    @InjectRepository(WorkingHourEntity) private readonly workingHours: Repository<WorkingHourEntity>,
    @InjectRepository(RecurringTimeOffEntity) private readonly recurringTimeOffs: Repository<RecurringTimeOffEntity>,
    @InjectRepository(TimeOffEntity) private readonly timeOffs: Repository<TimeOffEntity>,
  ) {}

  async list(user: UserEntity, page = 1, perPage = 10) {
    const currentPage = Math.max(1, page);

    const [rows, total] = await this.units.findAndCount({
      where: { user_id: user.id },
      relations: ['branch'],
      order: { name: 'ASC' },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    });

    return {
      data: rows.map((unit) => this.serialize(unit)),
      meta: { current_page: currentPage, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)) },
    };
  }

  async create(user: UserEntity, payload: UnitPayloadDto) {
    const count = await this.units.count({ where: { user_id: user.id } });

    if (count >= MAX_UNITS_PER_USER) {
      throw new ValidationException('unit.messages.limit_reached');
    }

    const unit = this.units.create({
      user_id: user.id,
      public_id: randomBytes(8).toString('hex'),
      branch_id: payload.branch_id,
      name: payload.name,
      description: payload.description ?? null,
      is_active: payload.is_active,
    });

    const saved = await this.units.save(unit);

    return this.serialize(await this.findOwned(user, saved.public_id));
  }

  async update(user: UserEntity, publicId: string, payload: UnitPayloadDto) {
    const unit = await this.findOwned(user, publicId);

    unit.branch_id = payload.branch_id;
    unit.name = payload.name;
    unit.description = payload.description ?? null;
    unit.is_active = payload.is_active;

    await this.units.save(unit);

    return this.serialize(await this.findOwned(user, publicId));
  }

  async remove(user: UserEntity, publicId: string): Promise<void> {
    const unit = await this.findOwned(user, publicId);

    await this.units.delete({ id: unit.id });
  }

  async detail(user: UserEntity, publicId: string) {
    const unit = await this.findOwned(user, publicId);

    const [workingHours, recurring, timeOffs] = await Promise.all([
      this.workingHours.find({ where: { unit_id: unit.id }, order: { day_of_week: 'ASC', start_time: 'ASC' } }),
      this.recurringTimeOffs.find({ where: { unit_id: unit.id }, order: { day_of_week: 'ASC', start_time: 'ASC' } }),
      this.timeOffs.find({ where: { unit_id: unit.id }, order: { starts_at: 'ASC' } }),
    ]);

    return {
      unit: this.serialize(unit),
      working_hours: this.groupByDay(workingHours, (row) => ({
        id: row.id,
        day_of_week: row.day_of_week,
        start_time: row.start_time.slice(0, 5),
        end_time: row.end_time.slice(0, 5),
        is_active: row.is_active,
      })),
      recurring_time_offs: this.groupByDay(recurring, (row) => ({
        id: row.id,
        day_of_week: row.day_of_week,
        start_time: row.start_time.slice(0, 5),
        end_time: row.end_time.slice(0, 5),
        reason: row.reason,
        is_active: row.is_active,
        valid_from: row.valid_from,
        valid_until: row.valid_until,
      })),
      time_offs: timeOffs.map((row) => ({
        id: row.id,
        starts_at: this.toInputValue(row.starts_at),
        ends_at: this.toInputValue(row.ends_at),
        reason: row.reason,
      })),
    };
  }

  async replaceWorkingHours(user: UserEntity, publicId: string, days: WorkingHourPayload[]) {
    const unit = await this.findOwned(user, publicId);

    this.assertNoOverlap(days.map((row) => ({ start: row.start_time, end: row.end_time })), 'unit.exceptions.working_hours_overlap');

    await this.workingHours.delete({ unit_id: unit.id });

    if (days.length > 0) {
      await this.workingHours.save(
        days.map((row) =>
          this.workingHours.create({
            unit_id: unit.id,
            day_of_week: row.day_of_week,
            start_time: row.start_time,
            end_time: row.end_time,
            is_active: row.is_active,
          }),
        ),
      );
    }

    return this.detail(user, publicId);
  }

  async replaceRecurringTimeOffs(user: UserEntity, publicId: string, days: RecurringTimeOffPayload[]) {
    const unit = await this.findOwned(user, publicId);

    for (const row of days) {
      if (row.valid_from && row.valid_until && row.valid_until < row.valid_from) {
        throw new ValidationException('unit.exceptions.recurring_time_offs_invalid_date_range');
      }
    }

    this.assertNoOverlap(
      days.map((row) => ({ start: row.start_time, end: row.end_time })),
      'unit.exceptions.recurring_time_offs_overlap',
    );

    await this.recurringTimeOffs.delete({ unit_id: unit.id });

    if (days.length > 0) {
      await this.recurringTimeOffs.save(
        days.map((row) =>
          this.recurringTimeOffs.create({
            unit_id: unit.id,
            day_of_week: row.day_of_week,
            start_time: row.start_time,
            end_time: row.end_time,
            reason: row.reason ?? null,
            is_active: row.is_active,
            valid_from: row.valid_from ?? null,
            valid_until: row.valid_until ?? null,
          }),
        ),
      );
    }

    return this.detail(user, publicId);
  }

  async replaceTimeOffs(user: UserEntity, publicId: string, items: TimeOffPayload[]) {
    const unit = await this.findOwned(user, publicId);

    const sorted = [...items].sort((left, right) => left.starts_at.localeCompare(right.starts_at));

    for (let index = 1; index < sorted.length; index += 1) {
      if (sorted[index].starts_at < sorted[index - 1].ends_at) {
        throw new ValidationException('unit.exceptions.time_offs_overlap');
      }
    }

    await this.timeOffs.delete({ unit_id: unit.id });

    if (sorted.length > 0) {
      await this.timeOffs.save(
        sorted.map((row) =>
          this.timeOffs.create({
            unit_id: unit.id,
            starts_at: new Date(row.starts_at.replace('T', ' ')),
            ends_at: new Date(row.ends_at.replace('T', ' ')),
            reason: row.reason ?? null,
          }),
        ),
      );
    }

    return this.detail(user, publicId);
  }

  async findOwned(user: UserEntity, publicId: string): Promise<UnitEntity> {
    const unit = await this.units.findOne({
      where: { public_id: publicId, user_id: user.id },
      relations: ['branch'],
    });

    if (!unit) {
      throw new NotFoundException('unit.messages.not_found');
    }

    return unit;
  }

  serialize(unit: UnitEntity) {
    return {
      id: unit.id,
      public_id: unit.public_id,
      branch_id: unit.branch_id,
      name: unit.name,
      description: unit.description,
      branch: unit.branch?.name ?? null,
      is_active: unit.is_active,
      created_at: unit.created_at,
      updated_at: unit.updated_at,
    };
  }

  private assertNoOverlap(rows: { start: string; end: string }[], errorKey: string): void {
    const sorted = [...rows].sort((left, right) => left.start.localeCompare(right.start));

    for (let index = 1; index < sorted.length; index += 1) {
      if (sorted[index].start < sorted[index - 1].end) {
        throw new ValidationException(errorKey);
      }
    }
  }

  private groupByDay<T>(rows: T[], map: (row: T) => Record<string, unknown> & { day_of_week: number }) {
    const grouped: Record<number, Record<string, unknown>[]> = { 1: [], 2: [], 3: [], 4: [], 5: [], 6: [], 7: [] };

    for (const row of rows) {
      const mapped = map(row);

      grouped[mapped.day_of_week].push(mapped);
    }

    return grouped;
  }

  private toInputValue(value: Date): string {
    const date = new Date(value);
    const pad = (input: number) => input.toString().padStart(2, '0');

    return (
      `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}` +
      `T${pad(date.getHours())}:${pad(date.getMinutes())}`
    );
  }
}
