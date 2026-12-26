import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

export type RentalType = 'short_term' | 'long_term';
export type PropertyType =
  | 'apartment'
  | 'house'
  | 'room'
  | 'garage'
  | 'garden'
  | 'parking'
  | 'other';

@Entity({ name: 'properties' })
export class PropertyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  user_id: number;

  @Column({ length: 32, unique: true })
  public_id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ length: 32 })
  rental_type: RentalType;

  @Column({ length: 32 })
  property_type: PropertyType;

  @Column({ length: 255, nullable: true })
  address_line_1: string | null;

  @Column({ length: 255, nullable: true })
  address_line_2: string | null;

  @Column({ length: 255, nullable: true })
  city: string | null;

  @Column({ length: 32, nullable: true })
  postcode: string | null;

  @Column({ type: 'char', length: 2, nullable: true })
  country_code: string | null;

  @Column({ length: 64, default: 'UTC' })
  timezone: string;

  @Column({ length: 2048, nullable: true })
  map_url: string | null;

  @Column({ type: 'smallint', nullable: true })
  max_guests: number | null;

  @Column({ type: 'smallint', nullable: true })
  size_sqm: number | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price_per_night: string | null;

  @Column({ type: 'tinyint', default: 1 })
  min_nights: number;

  @Column({ type: 'time', nullable: true })
  check_in_time: string | null;

  @Column({ type: 'time', nullable: true })
  check_out_time: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  cleaning_fee: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  price_per_month: string | null;

  @Column({ type: 'tinyint', default: 1 })
  min_months: number;

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  deposit_amount: string | null;

  @Column({ type: 'date', nullable: true })
  available_from: string | null;

  @Column({ default: false })
  utilities_included: boolean;

  @Column({ default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => UserEntity, (user) => user.properties, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;
}
