import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../common/prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { LoginDto } from './dto/login.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { JwtPayload } from './interfaces/jwt-payload.interface';

@Injectable()
export class AuthService {
  constructor(
    private prisma:  PrismaService,
    private jwt:     JwtService,
    private config:  ConfigService,
  ) {}

  // ── Validate credentials (used by LocalStrategy) ──────────────────────
  async validateUser(email: string, password: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    if (!user) return null;

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) return null;

    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const { passwordHash, ...safe } = user;
    return safe;
  }

  // ── Login: issue access + refresh tokens ─────────────────────────────
  async login(dto: LoginDto) {
    const user = await this.validateUser(dto.email, dto.password);

    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }

    if (!user.isActive) {
      throw new UnauthorizedException(
        'Your account has been suspended. Please contact the administrator.',
      );
    }

    const tokens = await this.generateTokens(user.id, user.email, user.role, user.name);

    // Persist refresh token
    await this.prisma.refreshToken.create({
      data: {
        token:     tokens.refreshToken,
        userId:    user.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
      },
    });

    return {
      ...tokens,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        phone: user.phone,
        role:  user.role,
      },
      // Frontend uses this to redirect to the correct portal
      redirectTo: this.getRedirectPath(user.role),
    };
  }

  // ── Refresh access token ─────────────────────────────────────────────
  async refreshTokens(refreshToken: string) {
    const stored = await this.prisma.refreshToken.findUnique({
      where:   { token: refreshToken },
      include: { user: true },
    });

    if (!stored) {
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (stored.expiresAt < new Date()) {
      await this.prisma.refreshToken.delete({ where: { token: refreshToken } });
      throw new UnauthorizedException('Refresh token expired. Please log in again.');
    }

    if (!stored.user.isActive) {
      throw new UnauthorizedException('Account has been suspended');
    }

    // Rotate: delete old, issue new
    await this.prisma.refreshToken.delete({ where: { token: refreshToken } });

    const tokens = await this.generateTokens(
      stored.user.id, stored.user.email, stored.user.role, stored.user.name,
    );

    await this.prisma.refreshToken.create({
      data: {
        token:     tokens.refreshToken,
        userId:    stored.user.id,
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
      },
    });

    return tokens;
  }

  // ── Logout: invalidate refresh token ─────────────────────────────────
  async logout(refreshToken: string) {
    await this.prisma.refreshToken.deleteMany({
      where: { token: refreshToken },
    });
    return { message: 'Logged out successfully' };
  }

  // ── Logout all devices ────────────────────────────────────────────────
  async logoutAll(userId: string) {
    await this.prisma.refreshToken.deleteMany({ where: { userId } });
    return { message: 'Logged out from all devices' };
  }

  // ── Change password ───────────────────────────────────────────────────
  async changePassword(userId: string, dto: ChangePasswordDto) {
    const user = await this.prisma.user.findUnique({ where: { id: userId } });

    const valid = await bcrypt.compare(dto.currentPassword, user.passwordHash);
    if (!valid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const newHash = await bcrypt.hash(dto.newPassword, 12);
    await this.prisma.user.update({
      where: { id: userId },
      data:  { passwordHash: newHash },
    });

    // Invalidate all sessions — user must log in again
    await this.prisma.refreshToken.deleteMany({ where: { userId } });

    return { message: 'Password changed. Please log in again.' };
  }

  // ── Get current user profile ──────────────────────────────────────────
  async getProfile(userId: string) {
    return this.prisma.user.findUnique({
      where:  { id: userId },
      select: { id: true, name: true, email: true, phone: true, role: true, createdAt: true },
    });
  }

  // ── Helpers ───────────────────────────────────────────────────────────
  private async generateTokens(id: string, email: string, role: Role, name: string) {
    const payload: JwtPayload = { sub: id, email, role, name };

    const [accessToken, refreshToken] = await Promise.all([
      this.jwt.signAsync(payload, {
        secret:    this.config.get('JWT_SECRET'),
        expiresIn: this.config.get('JWT_EXPIRES_IN', '15m'),
      }),
      this.jwt.signAsync(payload, {
        secret:    this.config.get('JWT_REFRESH_SECRET'),
        expiresIn: this.config.get('JWT_REFRESH_EXPIRES_IN', '30d'),
        jwtid:     uuidv4(), // Unique token ID
      }),
    ]);

    return { accessToken, refreshToken };
  }

  private getRedirectPath(role: Role): string {
    const paths: Record<Role, string> = {
      ADMIN:     '/admin/dashboard',
      WAREHOUSE: '/warehouse/dashboard',
      DRIVER:    '/driver/dashboard',
      CUSTOMER:  '/customer/dashboard',
    };
    return paths[role];
  }
}
