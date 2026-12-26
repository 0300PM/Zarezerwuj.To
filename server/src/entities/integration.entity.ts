import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';
import { BookingCalendarEventEntity } from './booking-calendar-event.entity';
import { IntegrationCalendarSettingEntity } from './integration-calendar-setting.entity';

export type IntegrationProviderName = 'google' | 'microsoft' | 'apple';
export type IntegrationTypeName = 'calendar';

@Entity({ name: 'integrations' })
export class IntegrationEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id' })
  user_id: number;

  @Column({ length: 32 })
  type: IntegrationTypeName;

  @Column({ length: 32 })
  provider: IntegrationProviderName;

  @Column({ length: 255, nullable: true })
  provider_account_id: string | null;

  @Column({ length: 255, nullable: true })
  email: string | null;

  @Column({ length: 255, nullable: true })
  name: string | null;

  @Column({ type: 'text', nullable: true })
  access_token: string | null;

  @Column({ type: 'text', nullable: true })
  refresh_token: string | null;

  @Column({ type: 'timestamp', nullable: true })
  token_expires_at: Date | null;

  @Column({ type: 'json', nullable: true })
  scopes: string[] | null;

  @Column({ type: 'json', nullable: true })
  meta: Record<string, unknown> | null;

  @Column({ default: true })
  is_active: boolean;

  @Column({ default: false })
  is_primary: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => UserEntity, (user) => user.integrations, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  @OneToOne(() => IntegrationCalendarSettingEntity, (settings) => settings.integration)
  calendarSettings: IntegrationCalendarSettingEntity | null;

  @OneToMany(() => BookingCalendarEventEntity, (event) => event.integration)
  bookingCalendarEvents: BookingCalendarEventEntity[];

  tokenExpiresSoon(bufferSeconds = 300): boolean {
    if (!this.token_expires_at) {
      return false;
    }

    const expiresAt = new Date(this.token_expires_at).getTime();
    const threshold = Date.now() + bufferSeconds * 1000;

    return expiresAt <= threshold;
  }

  hasRefreshToken(): boolean {
    return Boolean(this.refresh_token);
  }
}
