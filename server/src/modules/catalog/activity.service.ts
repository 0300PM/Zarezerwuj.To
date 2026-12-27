import { ValidationException } from '../../common/errors/domain.exception';
import { ActivityEntity } from '../../entities/activity.entity';
import { UserEntity } from '../../entities/user.entity';
import { ActivityPayloadDto } from './dto/activity.dto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';

const MAX_ACTIVITIES_PER_USER = 100;

@Injectable()
export class ActivityService {
  constructor(@InjectRepository(ActivityEntity) private readonly activities: Repository<ActivityEntity>) {}

  async list(user: UserEntity, page = 1, perPage = 10) {
    const currentPage = Math.max(1, page);

    const [rows, total] = await this.activities.findAndCount({
      where: { user_id: user.id },
      order: { name: 'ASC' },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    });

    return {
      data: rows.map((activity) => this.serialize(activity)),
      meta: { current_page: currentPage, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)) },
    };
  }

  async create(user: UserEntity, payload: ActivityPayloadDto) {
    const count = await this.activities.count({ where: { user_id: user.id } });

    if (count >= MAX_ACTIVITIES_PER_USER) {
      throw new ValidationException('activity.messages.limit_reached');
    }

    const activity = this.activities.create({
      user_id: user.id,
      public_id: randomBytes(8).toString('hex'),
      name: payload.name,
      duration_minutes: payload.duration_minutes,
      buffer_before_minutes: payload.buffer_before_minutes ?? 0,
      buffer_after_minutes: payload.buffer_after_minutes ?? 0,
      is_active: payload.is_active,
    });

    return this.serialize(await this.activities.save(activity));
  }

  async update(user: UserEntity, publicId: string, payload: ActivityPayloadDto) {
    const activity = await this.findOwned(user, publicId);

    activity.name = payload.name;
    activity.duration_minutes = payload.duration_minutes;
    activity.buffer_before_minutes = payload.buffer_before_minutes ?? 0;
    activity.buffer_after_minutes = payload.buffer_after_minutes ?? 0;
    activity.is_active = payload.is_active;

    return this.serialize(await this.activities.save(activity));
  }

  async remove(user: UserEntity, publicId: string): Promise<void> {
    const activity = await this.findOwned(user, publicId);

    await this.activities.delete({ id: activity.id });
  }

  async findOwned(user: UserEntity, publicId: string): Promise<ActivityEntity> {
    const activity = await this.activities.findOne({ where: { public_id: publicId, user_id: user.id } });

    if (!activity) {
      throw new NotFoundException('activity.messages.not_found');
    }

    return activity;
  }

  serialize(activity: ActivityEntity) {
    return {
      id: activity.id,
      public_id: activity.public_id,
      name: activity.name,
      duration_minutes: activity.duration_minutes,
      buffer_before_minutes: activity.buffer_before_minutes,
      buffer_after_minutes: activity.buffer_after_minutes,
      is_active: activity.is_active,
      created_at: activity.created_at,
      updated_at: activity.updated_at,
    };
  }
}
