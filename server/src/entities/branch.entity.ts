import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { UnitEntity } from './unit.entity';
import { BookingEntity } from './booking.entity';

@Entity({ name: 'branches' })
export class BranchEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  user_id: number;

  @Column({ length: 32, unique: true })
  public_id: string;

  @Column({ length: 255 })
  name: string;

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

  @Column({ default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => UserEntity, (user) => user.branches, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @OneToMany(() => UnitEntity, (unit) => unit.branch)
  units: UnitEntity[];

  @OneToMany(() => BookingEntity, (booking) => booking.branch)
  bookings: BookingEntity[];
}
