import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';

export class CreateUserDto {
  name:     string;
  email:    string;
  phone?:   string;
  password: string;
  role:     Role;
}

export class UpdateUserDto {
  name?:     string;
  email?:    string;
  phone?:    string;
  role?:     Role;
  isActive?: boolean;
}

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  // ── Create a new user (Admin only) ────────────────────────────────────
  async create(dto: CreateUserDto) {
    // Check if email already exists
    const exists = await this.prisma.user.findUnique({
      where: { email: dto.email },
    });
    if (exists) {
      throw new ConflictException('An account with this email already exists');
    }

    // Check phone uniqueness if provided
    if (dto.phone) {
      const phoneExists = await this.prisma.user.findUnique({
        where: { phone: dto.phone },
      });
      if (phoneExists) {
        throw new ConflictException('An account with this phone number already exists');
      }
    }

    const passwordHash = await bcrypt.hash(dto.password, 12);

    const user = await this.prisma.user.create({
      data: {
        name:         dto.name,
        email:        dto.email,
        phone:        dto.phone,
        passwordHash,
        role:         dto.role,
      },
      select: {
        id: true, name: true, email: true,
        phone: true, role: true, isActive: true, createdAt: true,
      },
    });

    return user;
  }

  // ── Get all users (paginated) ─────────────────────────────────────────
  async findAll(params: {
    page?: number;
    limit?: number;
    role?: Role;
    search?: string;
    isActive?: boolean;
  }) {
    const { page = 1, limit = 20, role, search, isActive } = params;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (role) where.role = role;
    if (isActive !== undefined) where.isActive = isActive;
    if (search) {
      where.OR = [
        { name:  { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { phone: { contains: search } },
      ];
    }

    const [users, total] = await this.prisma.$transaction([
      this.prisma.user.findMany({
        where,
        skip,
        take:    limit,
        orderBy: { createdAt: 'desc' },
        select: {
          id: true, name: true, email: true,
          phone: true, role: true, isActive: true, createdAt: true,
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return { data: users, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  // ── Get one user ─────────────────────────────────────────────────────
  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true, name: true, email: true,
        phone: true, role: true, isActive: true, createdAt: true,
        assignedTruck: {
          select: { truckCode: true, plateNumber: true, status: true },
        },
      },
    });

    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  // ── Update user ───────────────────────────────────────────────────────
  async update(id: string, dto: UpdateUserDto) {
    await this.findOne(id); // Throws if not found

    if (dto.email) {
      const existing = await this.prisma.user.findFirst({
        where: { email: dto.email, NOT: { id } },
      });
      if (existing) throw new ConflictException('Email already in use');
    }

    return this.prisma.user.update({
      where: { id },
      data:  dto,
      select: {
        id: true, name: true, email: true,
        phone: true, role: true, isActive: true, updatedAt: true,
      },
    });
  }

  // ── Suspend a user (Admin only) ───────────────────────────────────────
  async suspend(id: string) {
    await this.findOne(id);
    return this.prisma.user.update({
      where: { id },
      data:  { isActive: false },
      select: { id: true, name: true, isActive: true },
    });
  }

  // ── Reactivate a user ─────────────────────────────────────────────────
  async activate(id: string) {
    await this.findOne(id);
    return this.prisma.user.update({
      where: { id },
      data:  { isActive: true },
      select: { id: true, name: true, isActive: true },
    });
  }

  // ── Reset a user's password (Admin only) ─────────────────────────────
  async resetPassword(id: string, newPassword: string) {
    if (newPassword.length < 6) {
      throw new BadRequestException('Password must be at least 6 characters');
    }
    await this.findOne(id);
    const passwordHash = await bcrypt.hash(newPassword, 12);
    await this.prisma.user.update({ where: { id }, data: { passwordHash } });
    return { message: 'Password reset successfully' };
  }

  // ── Count by role (for Admin dashboard KPIs) ─────────────────────────
  async countByRole() {
    const counts = await this.prisma.user.groupBy({
      by:     ['role'],
      _count: { role: true },
      where:  { isActive: true },
    });
    return counts.reduce((acc, c) => {
      acc[c.role] = c._count.role;
      return acc;
    }, {} as Record<string, number>);
  }
}
