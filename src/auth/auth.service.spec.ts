import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';
import { Role } from '../common/enums/role.enum';

describe('AuthService', () => {
  let service: AuthService;
  let users: jest.Mocked<
    Pick<UsersService, 'findByEmail' | 'findById' | 'create'>
  >;
  let jwt: jest.Mocked<Pick<JwtService, 'sign'>>;

  beforeEach(() => {
    users = {
      findByEmail: jest.fn(),
      findById: jest.fn(),
      create: jest.fn(),
    };
    jwt = { sign: jest.fn() };
    const config = {
      get: jest.fn((k: string, d?: string) => {
        const m: Record<string, string> = {
          JWT_ACCESS_EXPIRES: '15m',
          JWT_REFRESH_EXPIRES: '7d',
        };
        if (m[k] !== undefined) {
          return m[k];
        }
        return d;
      }),
      getOrThrow: jest.fn((k: string) => {
        if (k === 'JWT_REFRESH_SECRET') {
          return 'refresh-secret';
        }
        throw new Error(`missing ${k}`);
      }),
    } as unknown as ConfigService;

    service = new AuthService(
      users as unknown as UsersService,
      jwt as unknown as JwtService,
      config,
    );
  });

  it('register throws when email exists', async () => {
    users.findByEmail.mockResolvedValue({
      id: 1,
      email: 'a@b.com',
      password: 'x',
      role: Role.USER,
      createdAt: new Date(),
      tasks: [],
    });
    await expect(
      service.register('a@b.com', 'password123'),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(users.create).not.toHaveBeenCalled();
  });

  it('login throws when user missing', async () => {
    users.findByEmail.mockResolvedValue(null);
    await expect(service.login('a@b.com', 'x')).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('register issues access and refresh tokens', async () => {
    users.findByEmail.mockResolvedValue(null);
    users.create.mockResolvedValue({
      id: 2,
      email: 'new@user.com',
      password: 'hashed',
      role: Role.USER,
      createdAt: new Date(),
      tasks: [],
    });
    jwt.sign
      .mockReturnValueOnce('access.jwt')
      .mockReturnValueOnce('refresh.jwt');

    const out = await service.register('new@user.com', 'password123');

    expect(out).toEqual({
      accessToken: 'access.jwt',
      refreshToken: 'refresh.jwt',
    });
    expect(jwt.sign).toHaveBeenCalledTimes(2);
  });
});
