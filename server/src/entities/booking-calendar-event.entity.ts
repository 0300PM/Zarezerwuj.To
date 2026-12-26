import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BookingEntity } from './booking.entity';
import { IntegrationEntity } from './integration.entity';

export type CalendarEventStatus = 'synced' | 'failed' | 'deleted';

@Entity({ name: 'booking_calendar_events' })
export class BookingCalendarEventEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'booking_id' })
  booking_id: number;

  @Column({ name: 'integration_id' })
  integration_id: number;

  @Column({ length: 32 })
  provider: string;

  @Column({ length: 191 })
  calendar_id: string;

  @Column({ length: 191 })
  provider_event_id: string;

  @Column({ length: 32, default: 'synced' })
  status: CalendarEventStatus;

  @Column({ type: 'timestamp', nullable: true })
  synced_at: Date | null;

  @Column({ type: 'text', nullable: true })
  last_error: string | null;

  @Column({ type: 'timestamp', nullable: true })
  last_error_at: Date | null;

  @Column({ type: 'json', nullable: true })
  meta: Record<string, unknown> | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => BookingEntity, (booking) => booking.calendarEvents, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'booking_id' })
  booking: BookingEntity;

  @ManyToOne(() => IntegrationEntity, (integration) => integration.bookingCalendarEvents, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'integration_id' })
  integration: IntegrationEntity;

  isDeleted(): boolean {
    return this.status === 'deleted';
  }
}
