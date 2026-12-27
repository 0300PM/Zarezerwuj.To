import { ValidationException } from '../../common/errors/domain.exception';
import { BookingEntity } from '../../entities/booking.entity';
import { BranchEntity } from '../../entities/branch.entity';
import { UnitEntity } from '../../entities/unit.entity';
import { UserEntity } from '../../entities/user.entity';
import { BranchPayloadDto } from './dto/branch.dto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';

const MAX_BRANCHES_PER_USER = 10;

@Injectable()
export class BranchService {
  constructor(
    @InjectRepository(BranchEntity) private readonly branches: Repository<BranchEntity>,
    @InjectRepository(UnitEntity) private readonly units: Repository<UnitEntity>,
    @InjectRepository(BookingEntity) private readonly bookings: Repository<BookingEntity>,
  ) {}

  async list(user: UserEntity, page = 1, perPage = 10) {
    const currentPage = Math.max(1, page);

    const [rows, total] = await this.branches.findAndCount({
      where: { user_id: user.id },
      order: { name: 'ASC' },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    });

    return {
      data: rows.map((branch) => this.serialize(branch)),
      meta: { current_page: currentPage, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)) },
    };
  }

  async create(user: UserEntity, payload: BranchPayloadDto) {
    const count = await this.branches.count({ where: { user_id: user.id } });

    if (count >= MAX_BRANCHES_PER_USER) {
      throw new ValidationException('branch.messages.limit_reached');
    }

    const branch = this.branches.create({
      user_id: user.id,
      public_id: randomBytes(8).toString('hex'),
      name: payload.name,
      address_line_1: payload.address_line_1 ?? null,
      address_line_2: payload.address_line_2 ?? null,
      city: payload.city ?? null,
      postcode: payload.postcode ?? null,
      country_code: payload.country_code ?? null,
      timezone: payload.timezone,
      is_active: payload.is_active,
    });

    return this.serialize(await this.branches.save(branch));
  }

  async update(user: UserEntity, publicId: string, payload: BranchPayloadDto) {
    const branch = await this.findOwned(user, publicId);

    branch.name = payload.name;
    branch.address_line_1 = payload.address_line_1 ?? null;
    branch.address_line_2 = payload.address_line_2 ?? null;
    branch.city = payload.city ?? null;
    branch.postcode = payload.postcode ?? null;
    branch.country_code = payload.country_code ?? null;
    branch.timezone = payload.timezone;
    branch.is_active = payload.is_active;

    return this.serialize(await this.branches.save(branch));
  }

  async remove(user: UserEntity, publicId: string): Promise<void> {
    const branch = await this.findOwned(user, publicId);
    const unitsCount = await this.units.count({ where: { branch_id: branch.id } });

    if (unitsCount > 0) {
      throw new ValidationException('branch.messages.has_units');
    }

    const bookingsCount = await this.bookings.count({ where: { branch_id: branch.id } });

    if (bookingsCount > 0) {
      throw new ValidationException('branch.messages.has_bookings');
    }

    await this.branches.delete({ id: branch.id });
  }

  async findOwned(user: UserEntity, publicId: string): Promise<BranchEntity> {
    const branch = await this.branches.findOne({ where: { public_id: publicId, user_id: user.id } });

    if (!branch) {
      throw new NotFoundException('branch.messages.not_found');
    }

    return branch;
  }

  serialize(branch: BranchEntity) {
    return {
      id: branch.id,
      public_id: branch.public_id,
      name: branch.name,
      address_line_1: branch.address_line_1,
      address_line_2: branch.address_line_2,
      city: branch.city,
      postcode: branch.postcode,
      country_code: branch.country_code,
      timezone: branch.timezone,
      is_active: branch.is_active,
      address_label: this.addressLabel(branch),
      created_at: branch.created_at,
      updated_at: branch.updated_at,
    };
  }

  private addressLabel(branch: BranchEntity): string | null {
    const parts = [
      branch.address_line_1,
      branch.address_line_2,
      branch.city,
      branch.postcode,
      branch.country_code,
    ].filter((value): value is string => Boolean(value));

    return parts.length === 0 ? null : parts.join(', ');
  }
}
