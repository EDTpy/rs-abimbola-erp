import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Role } from '@prisma/client';

// ── @Roles(...roles) decorator ────────────────────────────────────────────
// Usage: @Roles(Role.ADMIN, Role.WAREHOUSE)
export const ROLES_KEY = 'roles';
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

// ── @CurrentUser() param decorator ───────────────────────────────────────
// Usage: @CurrentUser() user: User  (in controller method params)
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
