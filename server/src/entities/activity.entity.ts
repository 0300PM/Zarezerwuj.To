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
import { PriceEntity } from './price.entity';
import { BookingEntity } from './booking.entity';

@Entity({ name: 'activities' })
export class ActivityEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  user_id: number;

  @Column({ length: 32, unique: true })
  public_id: string;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'smallint' })
  duration_minutes: number;

  @Column({ type: 'smallint', default: 0 })
  buffer_before_minutes: number;

  @Column({ type: 'smallint', default: 0 })
  buffer_after_minutes: number;

  @Column({ default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => UserEntity, (user) => user.activities, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @OneToMany(() => PriceEntity, (price) => price.activity)
  prices: PriceEntity[];

  @OneToMany(() => BookingEntity, (booking) => booking.activity)
  bookings: BookingEntity[];
}
