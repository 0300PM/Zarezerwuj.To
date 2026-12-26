import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { AuthGuard } from '../../common/guards/auth.guard';
import { OnboardingGuard } from '../../common/guards/onboarding.guard';
import { BookingEntity, BookingStatus } from '../../entities/booking.entity';
import { UserEntity } from '../../entities/user.entity';
import { BookingService } from './booking.service';

@Controller('api/bookings')
@UseGuards(AuthGuard, OnboardingGuard)
export class BookingController {
  constructor(
    @InjectRepository(BookingEntity) private readonly bookings: Repository<BookingEntity>,
    private readonly service: BookingService,
  ) {}

  @Get()
  async index(@CurrentUser() user: UserEntity, @Query('page') page = '1') {
    const perPage = 15;
    const currentPage = Math.max(1, Number(page) || 1);

    const [rows, total] = await this.bookings
      .createQueryBuilder('booking')
      .innerJoin('booking.branch', 'branch')
      .leftJoinAndSelect('booking.branch', 'branchJoin')
      .leftJoinAndSelect('booking.unit', 'unit')
      .leftJoinAndSelect('booking.activity', 'activity')
      .leftJoinAndSelect('booking.customer', 'customer')
      .where('branch.user_id = :userId', { userId: user.id })
      .orderBy('booking.starts_at', 'DESC')
      .skip((currentPage - 1) * perPage)
      .take(perPage)
      .getManyAndCount();

    return {
      data: rows.map((booking) => this.serialize(booking)),
      meta: {
        current_page: currentPage,
        per_page: perPage,
        total,
        last_page: Math.max(1, Math.ceil(total / perPage)),
      },
    };
  }

  @Post(':id/cancel')
  async cancel(@CurrentUser() user: UserEntity, @Param('id') id: string) {
    const booking = await this.findOwned(user, Number(id));
    const cancelled = await this.service.cancel(booking);

    return { message: 'Booking cancelled.', data: this.serialize(cancelled) };
  }

  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: UserEntity,
    @Param('id') id: string,
    @Body() body: { status: BookingStatus },
  ) {
    const booking = await this.findOwned(user, Number(id));
    const updated = await this.service.updateStatus(booking, body.status);

    return { message: 'Booking status updated.', data: this.serialize(updated) };
  }

  @Delete(':id')
  async destroy(@CurrentUser() user: UserEntity, @Param('id') id: string) {
    const booking = await this.findOwned(user, Number(id));

    await this.bookings.delete({ id: booking.id });

    return { message: 'Booking deleted.' };
  }

  private async findOwned(user: UserEntity, id: number): Promise<BookingEntity> {
    const booking = await this.bookings.findOne({
      where: { id },
      relations: ['branch', 'unit', 'activity', 'customer'],
    });

    if (!booking || booking.branch?.user_id !== user.id) {
      throw new Error('Booking not found.');
    }

    return booking;
  }

  private serialize(booking: BookingEntity) {
    return {
      id: booking.id,
      branch: booking.branch ? { id: booking.branch_id, name: booking.branch.name } : null,
      unit: booking.unit ? { id: booking.unit_id, name: booking.unit.name } : null,
      activity: booking.activity ? { id: booking.activity_id, name: booking.activity.name } : null,
      customer: booking.customer
        ? {
            id: booking.customer_id,
            first_name: booking.customer.first_name,
            last_name: booking.customer.last_name,
            email: booking.customer.email,
          }
        : null,
      status: booking.status,
      note: booking.note,
      starts_at: booking.starts_at,
      ends_at: booking.ends_at,
      confirmed_at: booking.confirmed_at,
      cancelled_at: booking.cancelled_at,
      created_at: booking.created_at,
    };
  }
}
