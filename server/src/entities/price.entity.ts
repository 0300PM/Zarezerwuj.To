import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ActivityEntity } from './activity.entity';
import { UnitEntity } from './unit.entity';

@Entity({ name: 'prices' })
export class PriceEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'activity_id' })
  activity_id: number;

  @Column({ name: 'unit_id' })
  unit_id: number;

  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: string;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @ManyToOne(() => ActivityEntity, (activity) => activity.prices, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'activity_id' })
  activity: ActivityEntity;

  @ManyToOne(() => UnitEntity, (unit) => unit.prices, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'unit_id' })
  unit: UnitEntity;
}
