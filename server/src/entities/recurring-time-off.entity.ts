import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UnitEntity } from './unit.entity';

@Entity({ name: 'recurring_time_offs' })
export class RecurringTimeOffEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'unit_id' })
  unit_id: number;

  @Column({ type: 'tinyint' })
  day_of_week: number;

  @Column({ type: 'time' })
  start_time: string;

  @Column({ type: 'time' })
  end_time: string;

  @Column({ length: 255, nullable: true })
  reason: string | null;

  @Column({ default: true })
  is_active: boolean;

  @Column({ type: 'date', nullable: true })
  valid_from: string | null;

  @Column({ type: 'date', nullable: true })
  valid_until: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => UnitEntity, (unit) => unit.recurringTimeOffs, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'unit_id' })
  unit: UnitEntity;
}
