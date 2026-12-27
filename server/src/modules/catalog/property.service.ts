import { ValidationException } from '../../common/errors/domain.exception';
import { PropertyEntity } from '../../entities/property.entity';
import { UserEntity } from '../../entities/user.entity';
import { PropertyPayloadDto } from './dto/property.dto';
import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { Repository } from 'typeorm';

const MAX_PROPERTIES_PER_USER = 10;

@Injectable()
export class PropertyService {
  constructor(@InjectRepository(PropertyEntity) private readonly properties: Repository<PropertyEntity>) {}

  async list(user: UserEntity, page = 1, perPage = 10) {
    const currentPage = Math.max(1, page);

    const [rows, total] = await this.properties.findAndCount({
      where: { user_id: user.id },
      order: { name: 'ASC' },
      skip: (currentPage - 1) * perPage,
      take: perPage,
    });

    return {
      data: rows.map((property) => this.serialize(property)),
      meta: { current_page: currentPage, per_page: perPage, total, last_page: Math.max(1, Math.ceil(total / perPage)) },
    };
  }

  async create(user: UserEntity, payload: PropertyPayloadDto) {
    const count = await this.properties.count({ where: { user_id: user.id } });

    if (count >= MAX_PROPERTIES_PER_USER) {
      throw new ValidationException('property.messages.limit_reached');
    }

    const saved = await this.properties.save(
      this.properties.create({
        ...this.attributes(payload),
        user_id: user.id,
        public_id: randomBytes(8).toString('hex'),
      }),
    );

    return this.serialize(saved);
  }

  async update(user: UserEntity, publicId: string, payload: PropertyPayloadDto) {
    const property = await this.findOwned(user, publicId);

    Object.assign(property, this.attributes(payload));

    return this.serialize(await this.properties.save(property));
  }

  async remove(user: UserEntity, publicId: string): Promise<void> {
    const property = await this.findOwned(user, publicId);

    await this.properties.delete({ id: property.id });
  }

  async findOwned(user: UserEntity, publicId: string): Promise<PropertyEntity> {
    const property = await this.properties.findOne({ where: { public_id: publicId, user_id: user.id } });

    if (!property) {
      throw new NotFoundException('property.messages.not_found');
    }

    return property;
  }

  private attributes(payload: PropertyPayloadDto) {
    return {
      name: payload.name,
      description: payload.description ?? null,
      rental_type: payload.rental_type as PropertyEntity['rental_type'],
      property_type: payload.property_type as PropertyEntity['property_type'],
      address_line_1: payload.address_line_1 ?? null,
      address_line_2: payload.address_line_2 ?? null,
      city: payload.city ?? null,
      postcode: payload.postcode ?? null,
      country_code: payload.country_code ?? null,
      timezone: payload.timezone,
      map_url: payload.map_url ?? null,
      max_guests: payload.max_guests ?? null,
      size_sqm: payload.size_sqm ?? null,
      price_per_night: payload.price_per_night ?? null,
      min_nights: payload.min_nights,
      check_in_time: payload.check_in_time ?? null,
      check_out_time: payload.check_out_time ?? null,
      cleaning_fee: payload.cleaning_fee ?? null,
      price_per_month: payload.price_per_month ?? null,
      min_months: payload.min_months,
      deposit_amount: payload.deposit_amount ?? null,
      available_from: payload.available_from ?? null,
      utilities_included: payload.utilities_included,
      is_active: payload.is_active,
    };
  }

  serialize(property: PropertyEntity) {
    return {
      id: property.id,
      public_id: property.public_id,
      name: property.name,
      description: property.description,
      rental_type: property.rental_type,
      property_type: property.property_type,
      address_line_1: property.address_line_1,
      address_line_2: property.address_line_2,
      city: property.city,
      postcode: property.postcode,
      country_code: property.country_code,
      timezone: property.timezone,
      map_url: property.map_url,
      max_guests: property.max_guests,
      size_sqm: property.size_sqm,
      price_per_night: property.price_per_night,
      min_nights: property.min_nights,
      check_in_time: property.check_in_time,
      check_out_time: property.check_out_time,
      cleaning_fee: property.cleaning_fee,
      price_per_month: property.price_per_month,
      min_months: property.min_months,
      deposit_amount: property.deposit_amount,
      available_from: property.available_from,
      utilities_included: property.utilities_included,
      is_active: property.is_active,
      created_at: property.created_at,
      updated_at: property.updated_at,
    };
  }
}
