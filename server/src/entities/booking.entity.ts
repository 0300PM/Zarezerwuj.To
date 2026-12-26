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
import { BranchEntity } from './branch.entity';
import { UnitEntity } from './unit.entity';
import { ActivityEntity } from './activity.entity';
import { CustomerEntity } from './customer.entity';
import { BookingCalendarEventEntity } from './booking-calendar-event.entity';

export type BookingStatus = 'pending' | 'confirmed' | 'cancelled' | 'completed';

@Entity({ name: 'bookings' })
export class BookingEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64, nullable: true, unique: true })
  public_token: string | null;

  @Column({ name: 'branch_id' })
  branch_id: number;

  @Column({ name: 'unit_id' })
  unit_id: number;

  @Column({ name: 'activity_id' })
  activity_id: number;

  @Column({ name: 'customer_id' })
  customer_id: number;

  @Column({ type: 'datetime' })
  starts_at: Date;

  @Column({ type: 'datetime' })
  ends_at: Date;

  @Column({ length: 32, default: 'pending' })
  status: BookingStatus;

  @Column({ type: 'text', nullable: true })
  note: string | null;

  @Column({ type: 'timestamp', nullable: true })
  confirmed_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  cancelled_at: Date | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => BranchEntity, (branch) => branch.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'branch_id' })
  branch: BranchEntity;

  @ManyToOne(() => UnitEntity, (unit) => unit.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'unit_id' })
  unit: UnitEntity;

  @ManyToOne(() => ActivityEntity, (activity) => activity.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activity_id' })
  activity: ActivityEntity;

  @ManyToOne(() => CustomerEntity, (customer) => customer.bookings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'customer_id' })
  customer: CustomerEntity;

  @OneToMany(() => BookingCalendarEventEntity, (event) => event.booking)
  calendarEvents: BookingCalendarEventEntity[];

  isTerminal(): boolean {
    return this.status === 'cancelled' || this.status === 'completed';
  }
}
