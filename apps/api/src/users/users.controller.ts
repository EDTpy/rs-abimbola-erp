import {
  Controller, Get, Post, Patch, Body,
  Param, Query, UseGuards, HttpCode, HttpStatus,
} from '@nestjs/common';
import { UsersService, CreateUserDto, UpdateUserDto } from './users.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '@prisma/client';

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
  constructor(private usersService: UsersService) {}

  /** POST /api/v1/users — Create new user. Admin only. */
  @Post()
  @Roles(Role.ADMIN)
  create(@Body() dto: CreateUserDto) {
    return this.usersService.create(dto);
  }

  /** GET /api/v1/users — List all users. Admin only. */
  @Get()
  @Roles(Role.ADMIN)
  findAll(
    @Query('page')     page?:     string,
    @Query('limit')    limit?:    string,
    @Query('role')     role?:     Role,
    @Query('search')   search?:   string,
    @Query('isActive') isActive?: string,
  ) {
    return this.usersService.findAll({
      page:     page     ? +page     : 1,
      limit:    limit    ? +limit    : 20,
      role,
      search,
      isActive: isActive ? isActive === 'true' : undefined,
    });
  }

  /** GET /api/v1/users/stats — User counts by role. Admin only. */
  @Get('stats')
  @Roles(Role.ADMIN)
  stats() {
    return this.usersService.countByRole();
  }

  /** GET /api/v1/users/:id — Get single user. Admin only. */
  @Get(':id')
  @Roles(Role.ADMIN)
  findOne(@Param('id') id: string) {
    return this.usersService.findOne(id);
  }

  /** PATCH /api/v1/users/:id — Update user. Admin only. */
  @Patch(':id')
  @Roles(Role.ADMIN)
  update(@Param('id') id: string, @Body() dto: UpdateUserDto) {
    return this.usersService.update(id, dto);
  }

  /** PATCH /api/v1/users/:id/suspend — Suspend user. Admin only. */
  @Patch(':id/suspend')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  suspend(@Param('id') id: string) {
    return this.usersService.suspend(id);
  }

  /** PATCH /api/v1/users/:id/activate — Reactivate user. Admin only. */
  @Patch(':id/activate')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  activate(@Param('id') id: string) {
    return this.usersService.activate(id);
  }

  /** PATCH /api/v1/users/:id/reset-password — Reset password. Admin only. */
  @Patch(':id/reset-password')
  @Roles(Role.ADMIN)
  @HttpCode(HttpStatus.OK)
  resetPassword(
    @Param('id') id: string,
    @Body('newPassword') newPassword: string,
  ) {
    return this.usersService.resetPassword(id, newPassword);
  }
}
