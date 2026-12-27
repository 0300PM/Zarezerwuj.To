import { ValidationException } from '../../common/errors/domain.exception';
import { ActivityEntity } from '../../entities/activity.entity';
import { BranchEntity } from '../../entities/branch.entity';
import { PriceEntity } from '../../entities/price.entity';
import { UnitEntity } from '../../entities/unit.entity';
import { UserEntity } from '../../entities/user.entity';
import { PricePayloadDto } from './dto/price.dto';
import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

@Injectable()
export class PriceService {
  constructor(
    @InjectRepository(PriceEntity) private readonly prices: Repository<PriceEntity>,
    @InjectRepository(BranchEntity) private readonly branches: Repository<BranchEntity>,
    @InjectRepository(UnitEntity) private readonly units: Repository<UnitEntity>,
    @InjectRepository(ActivityEntity) private readonly activities: Repository<ActivityEntity>,
  ) {}

  async page(user: UserEntity) {
    const [branches, units, activities, prices] = await Promise.all([
      this.branches.find({ where: { user_id: user.id, is_active: true }, order: { name: 'ASC' } }),
      this.units.find({ where: { user_id: user.id, is_active: true }, order: { name: 'ASC' } }),
      this.activities.find({ where: { user_id: user.id, is_active: true }, order: { name: 'ASC' } }),
      this.prices.find({ relations: ['unit', 'unit.branch', 'activity'], order: { created_at: 'DESC' } }),
    ]);

    return {
      default_currency_code: user.identitySettings?.default_currency_code ?? null,
      branches: branches.map((branch) => ({ id: branch.id, public_id: branch.public_id, name: branch.name })),
      units: units.map((unit) => ({
        id: unit.id,
        public_id: unit.public_id,
        branch_id: unit.branch_id,
        name: unit.name,
      })),
      activities: activities.map((activity) => ({
        id: activity.id,
        public_id: activity.public_id,
        name: activity.name,
      })),
      prices: prices
        .filter((price) => price.unit?.user_id === user.id)
        .map((price) => ({
          id: price.id,
          price: price.price,
          branch: price.unit?.branch
            ? { id: price.unit.branch.id, public_id: price.unit.branch.public_id, name: price.unit.branch.name }
            : null,
          unit: price.unit ? { id: price.unit.id, public_id: price.unit.public_id, name: price.unit.name } : null,
          activity: price.activity
            ? { id: price.activity.id, public_id: price.activity.public_id, name: price.activity.name }
            : null,
          created_at: price.created_at,
          updated_at: price.updated_at,
        })),
    };
  }

  async create(user: UserEntity, payload: PricePayloadDto) {
    const branch = await this.branches.findOne({ where: { id: payload.branch_id, user_id: user.id } });

    if (!branch) {
      throw new ValidationException('price.validation.branch_not_found');
    }

    const unit = await this.units.findOne({ where: { id: payload.unit_id, user_id: user.id, branch_id: branch.id } });

    if (!unit) {
      throw new ValidationException('price.validation.unit_not_found');
    }

    const activity = await this.activities.findOne({ where: { id: payload.activity_id, user_id: user.id } });

    if (!activity) {
      throw new ValidationException('price.validation.activity_not_found');
    }

    const existing = await this.prices.findOne({ where: { unit_id: unit.id, activity_id: activity.id } });

    if (existing) {
      throw new ConflictException('price.validation.price_already_exists');
    }

    const saved = await this.prices.save(
      this.prices.create({ unit_id: unit.id, activity_id: activity.id, price: payload.price }),
    );

    return { id: saved.id, price: saved.price };
  }

  async update(user: UserEntity, id: number, price: string) {
    const entity = await this.findOwned(user, id);

    entity.price = price;

    await this.prices.save(entity);

    return { id: entity.id, price: entity.price };
  }

  async remove(user: UserEntity, id: number): Promise<void> {
    const entity = await this.findOwned(user, id);

    await this.prices.delete({ id: entity.id });
  }

  private async findOwned(user: UserEntity, id: number): Promise<PriceEntity> {
    const price = await this.prices.findOne({ where: { id }, relations: ['unit'] });

    if (!price || price.unit?.user_id !== user.id) {
      throw new NotFoundException('price.validation.price_not_found');
    }

    return price;
  }
}
