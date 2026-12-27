import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_PIPE } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { LocaleMiddleware } from './common/middleware/locale.middleware';
import { I18nValidationPipe } from './common/pipes/i18n-validation.pipe';
import { DomainExceptionFilter } from './common/filters/domain-exception.filter';
import { configuration } from './config/configuration';
import { ENTITIES } from './entities';
import { AuthController } from './modules/auth/auth.controller';
import { AuthService } from './modules/auth/auth.service';
import { SessionService } from './modules/auth/session.service';
import { AvailabilityRepository } from './modules/booking/availability.repository';
import { AvailabilityService } from './modules/booking/availability.service';
import { BookingController } from './modules/booking/booking.controller';
import { BookingOptionsController } from './modules/booking/booking-options.controller';
import { BookingService } from './modules/booking/booking.service';
import { BookingOptionsQuery } from './modules/booking/queries/booking-options.query';
import { SlotGeneratorService } from './modules/booking/slot-generator.service';
import {
  ActivityController,
  BranchController,
  PriceController,
  PropertyController,
  UnitController,
} from './modules/catalog/catalog.controllers';
import { ActivityService } from './modules/catalog/activity.service';
import { BranchService } from './modules/catalog/branch.service';
import { PriceService } from './modules/catalog/price.service';
import { PropertyService } from './modules/catalog/property.service';
import { UnitService } from './modules/catalog/unit.service';
import { IdentityController } from './modules/identity/identity.controller';
import { IdentityService } from './modules/identity/identity.service';
import { CalendarController } from './modules/integration/calendar.controller';
import { CalendarService } from './modules/integration/calendar.service';
import { CalendarSyncService } from './modules/integration/calendar-sync.service';
import { GoogleCalendarProvider } from './modules/integration/google-calendar.provider';
import { GoogleTokenService } from './modules/integration/google-token.service';
import { LocaleController } from './modules/locale/locale.controller';
import { LocaleService } from './modules/locale/locale.service';
import { PublicBookingController } from './modules/public-booking/public-booking.controller';
import { PublicBookingService } from './modules/public-booking/public-booking.service';
import { BranchOptionsController } from './modules/region/branch-options.controller';
import { RegionController } from './modules/region/region.controller';
import { RegionService } from './modules/region/region.service';
import { WebhookController } from './modules/webhook/webhook.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, load: [configuration] }),
    JwtModule.register({}),
    ThrottlerModule.forRoot({
      throttlers: [
        { name: 'short', ttl: 1000, limit: 10 },
        { name: 'long', ttl: 60000, limit: 120 },
      ],
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        type: 'mysql',
        host: config.get<string>('database.host'),
        port: config.get<number>('database.port'),
        username: config.get<string>('database.username'),
        password: config.get<string>('database.password'),
        database: config.get<string>('database.name'),
        entities: ENTITIES,
        synchronize: false,
        migrationsRun: false,
        charset: 'utf8mb4',
      }),
    }),
    TypeOrmModule.forFeature(ENTITIES),
  ],
  controllers: [
    ActivityController,
    AuthController,
    BookingController,
    BookingOptionsController,
    BranchController,
    BranchOptionsController,
    CalendarController,
    IdentityController,
    LocaleController,
    PriceController,
    PropertyController,
    PublicBookingController,
    RegionController,
    UnitController,
    WebhookController,
  ],
  providers: [
    ActivityService,
    AuthService,
    AvailabilityRepository,
    AvailabilityService,
    BookingOptionsQuery,
    BookingService,
    BranchService,
    CalendarService,
    CalendarSyncService,
    GoogleCalendarProvider,
    GoogleTokenService,
    IdentityService,
    LocaleService,
    PriceService,
    PropertyService,
    PublicBookingService,
    RegionService,
    SessionService,
    SlotGeneratorService,
    UnitService,
    { provide: APP_GUARD, useClass: ThrottlerGuard },
    { provide: APP_PIPE, useClass: I18nValidationPipe },
    { provide: APP_FILTER, useClass: DomainExceptionFilter },
  ],
})
export class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer): void {
    consumer.apply(LocaleMiddleware).forRoutes('*');
  }
}
