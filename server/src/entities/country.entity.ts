import { Column, Entity, JoinTable, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { TimezoneEntity } from './timezone.entity';

@Entity({ name: 'countries' })
export class CountryEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'char', length: 3 })
  iso_numeric: string;

  @Column({ type: 'char', length: 2, unique: true })
  iso_alpha2: string;

  @Column({ type: 'char', length: 3 })
  iso_alpha3: string;

  @Column({ length: 128 })
  name: string;

  @Column({ length: 191, nullable: true })
  official_name: string | null;

  @Column({ length: 191, nullable: true })
  local_name: string | null;

  @Column({ length: 16, nullable: true })
  flag_emoji: string | null;

  @Column({ type: 'char', length: 2, nullable: true })
  default_language_code: string | null;

  @Column({ type: 'char', length: 3, nullable: true })
  default_currency_code: string | null;

  @Column({ length: 8, nullable: true })
  phone_code: string | null;

  @Column({ default: true })
  is_active: boolean;

  @ManyToMany(() => TimezoneEntity, (timezone) => timezone.countries)
  @JoinTable({
    name: 'country_timezone',
    joinColumn: { name: 'country_id', referencedColumnName: 'id' },
    inverseJoinColumn: { name: 'timezone_id', referencedColumnName: 'id' },
  })
  timezones: TimezoneEntity[];
}
