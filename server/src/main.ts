import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import { ConfigService } from '@nestjs/config';
import cookieParser from 'cookie-parser';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './common/filters/domain-exception.filter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { logger: ['error', 'warn'] });
  const config = app.get(ConfigService);

  app.use(cookieParser());
  app.useGlobalFilters(new DomainExceptionFilter());
  app.enableCors({
    origin: config.get<string>('frontendUrl'),
    credentials: true,
  });

  await app.listen(config.get<number>('port') ?? 3001);
}

void bootstrap();
