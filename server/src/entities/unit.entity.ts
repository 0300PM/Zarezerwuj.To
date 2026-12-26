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
import { BranchEntity } from './branch.entity';
import { BookingEntity } from './booking.entity';
import { PriceEntity } from './price.entity';
import { WorkingHourEntity } from './working-hour.entity';
import { TimeOffEntity } from './time-off.entity';
import { RecurringTimeOffEntity } from './recurring-time-off.entity';

@Entity({ name: 'units' })
export class UnitEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  user_id: number;

  @Column({ length: 32, unique: true })
  public_id: string;

  @Column({ name: 'branch_id' })
  branch_id: number;

  @Column({ length: 255 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ default: true })
  is_active: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => UserEntity, (user) => user.units, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @ManyToOne(() => BranchEntity, (branch) => branch.units, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id' })
  branch: BranchEntity;

  @OneToMany(() => PriceEntity, (price) => price.unit)
  prices: PriceEntity[];

  @OneToMany(() => BookingEntity, (booking) => booking.unit)
  bookings: BookingEntity[];

  @OneToMany(() => WorkingHourEntity, (workingHour) => workingHour.unit)
  workingHours: WorkingHourEntity[];

  @OneToMany(() => TimeOffEntity, (timeOff) => timeOff.unit)
  timeOffs: TimeOffEntity[];

  @OneToMany(() => RecurringTimeOffEntity, (timeOff) => timeOff.unit)
  recurringTimeOffs: RecurringTimeOffEntity[];
}
