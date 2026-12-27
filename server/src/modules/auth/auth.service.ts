import { ConnectedAccountEntity } from '../../entities/connected-account.entity';
import { UserEntity } from '../../entities/user.entity';
import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import { randomBytes } from 'crypto';
import { google } from 'googleapis';
import { Repository } from 'typeorm';

export interface GoogleProfile {
  providerUserId: string;
  email: string | null;
  name: string | null;
  avatar: string | null;
  accessToken: string | null;
  refreshToken: string | null;
  expiresIn: number | null;
  raw: Record<string, unknown>;
}

@Injectable()
export class AuthService {
  constructor(
    private readonly config: ConfigService,
    @InjectRepository(UserEntity) private readonly users: Repository<UserEntity>,
    @InjectRepository(ConnectedAccountEntity)
    private readonly accounts: Repository<ConnectedAccountEntity>,
  ) {}

  createOAuthClient(redirectUri: string) {
    return new google.auth.OAuth2(
      this.config.get<string>('google.clientId'),
      this.config.get<string>('google.clientSecret'),
      redirectUri,
    );
  }

  buildAuthUrl(redirectUri: string, scopes: string[]): string {
    const client = this.createOAuthClient(redirectUri);

    return client.generateAuthUrl({
      access_type: 'offline',
      prompt: 'consent',
      scope: scopes,
    });
  }

  async exchangeCode(redirectUri: string, code: string): Promise<GoogleProfile> {
    const client = this.createOAuthClient(redirectUri);
    const { tokens } = await client.getToken(code);

    client.setCredentials(tokens);

    const oauth2 = google.oauth2({ version: 'v2', auth: client });
    const profile = await oauth2.userinfo.get();

    return {
      providerUserId: profile.data.id ?? '',
      email: profile.data.email ?? null,
      name: profile.data.name ?? null,
      avatar: profile.data.picture ?? null,
      accessToken: tokens.access_token ?? null,
      refreshToken: tokens.refresh_token ?? null,
      expiresIn: tokens.expiry_date ? Math.round((tokens.expiry_date - Date.now()) / 1000) : null,
      raw: {
        scope: tokens.scope,
        token_type: tokens.token_type,
        id: profile.data.id,
        email: profile.data.email,
      },
    };
  }

  async resolveOAuthUser(profile: GoogleProfile): Promise<UserEntity> {
    const account = await this.accounts.findOne({
      where: { provider: 'google', provider_user_id: profile.providerUserId },
      relations: ['user'],
    });

    const expiresAt = profile.expiresIn ? new Date(Date.now() + profile.expiresIn * 1000) : null;

    if (account) {
      account.provider_email = profile.email;
      account.provider_name = profile.name;
      account.avatar = profile.avatar;
      account.access_token = profile.accessToken;
      account.refresh_token = profile.refreshToken ?? account.refresh_token;
      account.token_expires_at = expiresAt;

      await this.accounts.save(account);

      return account.user;
    }

    let user = profile.email ? await this.users.findOne({ where: { email: profile.email } }) : null;

    if (!user) {
      user = await this.users.save(
        this.users.create({
          name: profile.name ?? '',
          email: profile.email ?? '',
          password: randomBytes(32).toString('hex'),
        }),
      );
    }

    await this.accounts.save(
      this.accounts.create({
        user_id: user.id,
        provider: 'google',
        provider_user_id: profile.providerUserId,
        provider_email: profile.email,
        provider_name: profile.name,
        avatar: profile.avatar,
        access_token: profile.accessToken,
        refresh_token: profile.refreshToken,
        token_expires_at: expiresAt,
        meta: { raw: profile.raw },
      }),
    );

    return user;
  }

  async findById(id: number): Promise<UserEntity | null> {
    return this.users.findOne({
      where: { id },
      relations: ['identitySettings', 'regionSettings'],
    });
  }
}
