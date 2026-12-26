import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { UserEntity } from './user.entity';

export type BookingModeValue = 'services' | 'properties';

@Entity({ name: 'user_identity_settings' })
export class UserIdentitySettingsEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'user_id', unique: true })
  user_id: number;

  @Column({ length: 32, default: 'services' })
  mode: BookingModeValue;

  @Column({ length: 160 })
  brand_name: string;

  @Column({ length: 120, unique: true })
  slug: string;

  @Column({ length: 16, nullable: true })
  default_language_code: string | null;

  @Column({ length: 8, nullable: true })
  default_currency_code: string | null;

  @Column({ length: 8, nullable: true })
  default_country_code: string | null;

  @Column({ default: false })
  is_public: boolean;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @OneToOne(() => UserEntity, (user) => user.identitySettings, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user: UserEntity;

  isServicesMode(): boolean {
    return this.mode === 'services';
  }
}
