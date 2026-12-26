import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  OneToOne,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BranchEntity } from './branch.entity';
import { UnitEntity } from './unit.entity';
import { ActivityEntity } from './activity.entity';
import { PropertyEntity } from './property.entity';
import { IntegrationEntity } from './integration.entity';
import { ConnectedAccountEntity } from './connected-account.entity';
import { UserIdentitySettingsEntity } from './user-identity-settings.entity';
import { UserRegionSettingEntity } from './user-region-setting.entity';

@Entity({ name: 'users' })
export class UserEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 255 })
  name: string;

  @Column({ length: 255, unique: true })
  email: string;

  @Column({ length: 255 })
  password: string;

  @Column({ type: 'timestamp', nullable: true })
  email_verified_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  delete_requested_at: Date | null;

  @Column({ type: 'timestamp', nullable: true })
  deletion_scheduled_for: Date | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  remember_token: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @OneToOne(() => UserIdentitySettingsEntity, (identity) => identity.user)
  identitySettings: UserIdentitySettingsEntity | null;

  @OneToOne(() => UserRegionSettingEntity, (settings) => settings.user)
  regionSettings: UserRegionSettingEntity | null;

  @OneToMany(() => BranchEntity, (branch) => branch.user)
  branches: BranchEntity[];

  @OneToMany(() => UnitEntity, (unit) => unit.user)
  units: UnitEntity[];

  @OneToMany(() => ActivityEntity, (activity) => activity.user)
  activities: ActivityEntity[];

  @OneToMany(() => PropertyEntity, (property) => property.user)
  properties: PropertyEntity[];

  @OneToMany(() => IntegrationEntity, (integration) => integration.user)
  integrations: IntegrationEntity[];

  @OneToMany(() => ConnectedAccountEntity, (account) => account.user)
  connectedAccounts: ConnectedAccountEntity[];

  hasPendingDeletion(): boolean {
    return this.deletion_scheduled_for !== null;
  }

  hasCompletedIdentity(): boolean {
    const identity = this.identitySettings;

    if (!identity) {
      return false;
    }

    return Boolean(
      identity.brand_name &&
        identity.slug &&
        identity.default_language_code &&
        identity.default_currency_code &&
        identity.default_country_code,
    );
  }
}
