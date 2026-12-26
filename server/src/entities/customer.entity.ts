import {
  Column,
  CreateDateColumn,
  Entity,
  OneToMany,
  PrimaryGeneratedColumn,
  UpdateDateColumn,
} from 'typeorm';
import { BookingEntity } from './booking.entity';

@Entity({ name: 'customers' })
export class CustomerEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ length: 128 })
  first_name: string;

  @Column({ length: 128, nullable: true })
  last_name: string | null;

  @Column({ length: 255 })
  email: string;

  @Column({ length: 5, nullable: true })
  phone_code: string | null;

  @Column({ length: 16, nullable: true })
  phone: string | null;

  @CreateDateColumn({ type: 'timestamp' })
  created_at: Date;

  @UpdateDateColumn({ type: 'timestamp' })
  updated_at: Date;

  @OneToMany(() => BookingEntity, (booking) => booking.customer)
  bookings: BookingEntity[];
}
