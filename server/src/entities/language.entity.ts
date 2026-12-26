import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'languages' })
export class LanguageEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 16, unique: true })
  language_tag: string;

  @Column({ type: 'char', length: 3, nullable: true })
  iso_alpha3: string | null;

  @Column({ length: 64 })
  name: string;

  @Column({ length: 64 })
  local_name: string;

  @Column({ length: 16, nullable: true })
  flag_emoji: string | null;

  @Column({ length: 64, nullable: true })
  flag_icon: string | null;

  @Column({ length: 32 })
  date_format: string;

  @Column({ length: 32 })
  time_format: string;

  @Column({ length: 32 })
  datetime_format: string;

  @Column({ length: 2, default: '24' })
  hour_cycle: string;

  @Column({ length: 4, default: '.' })
  decimal_separator: string;

  @Column({ length: 8, default: ',' })
  thousands_separator: string;

  @Column({ default: true })
  is_active: boolean;
}
