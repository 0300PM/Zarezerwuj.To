import { Body, Controller, Headers, Post } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Controller('api/webhooks')
export class WebhookController {
  constructor(private readonly config: ConfigService) {}

  @Post('google/risc')
  googleRisc(@Body() body: Record<string, unknown>, @Headers('authorization') authorization?: string) {
    const expected = this.config.get<string>('googleRiscToken');

    if (expected && authorization !== `Bearer ${expected}`) {
      return { accepted: false };
    }

    return { accepted: true, events: Array.isArray(body?.events) ? body.events.length : 0 };
  }
}
