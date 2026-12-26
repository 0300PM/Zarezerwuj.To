import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity({ name: 'currencies' })
export class CurrencyEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ type: 'char', length: 3, unique: true })
  currency_code: string;

  @Column({ length: 128 })
  name: string;

  @Column({ length: 128 })
  local_name: string;

  @Column({ length: 16, nullable: true })
  flag_emoji: string | null;

  @Column({ type: 'tinyint', default: 2 })
  minor_unit: number;

  @Column({ length: 16, nullable: true })
  symbol_prefix: string | null;

  @Column({ length: 16, nullable: true })
  symbol_suffix: string | null;

  @Column({ default: true })
  is_active: boolean;
}
