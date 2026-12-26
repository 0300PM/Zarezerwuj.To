import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { IntegrationEntity } from './integration.entity';

@Entity({ name: 'integration_calendar_settings' })
export class IntegrationCalendarSettingEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'integration_id' })
  integration_id: number;

  @Column({ length: 191, nullable: true })
  selected_calendar_id: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @OneToOne(() => IntegrationEntity, (integration) => integration.calendarSettings, {
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'integration_id' })
  integration: IntegrationEntity;
}
