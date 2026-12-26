import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm';
import { CountryEntity } from './country.entity';

@Entity({ name: 'timezones' })
export class TimezoneEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 64, unique: true })
  name: string;

  @Column({ length: 128, nullable: true })
  display_name: string | null;

  @Column({ length: 32 })
  region: string;

  @Column({ length: 64, nullable: true })
  city: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  latitude: string | null;

  @Column({ type: 'decimal', precision: 10, scale: 7, nullable: true })
  longitude: string | null;

  @Column({ default: 0 })
  sort_order: number;

  @ManyToMany(() => CountryEntity, (country) => country.timezones)
  countries: CountryEntity[];
}
