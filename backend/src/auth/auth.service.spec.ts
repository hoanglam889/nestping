import { Test, TestingModule } from '@nestjs/testing';
import { JwtService } from '@nestjs/jwt';
import { UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { AuthService, DEFAULT_USER_ROLE, JWT_EXPIRES_IN_SECONDS } from './auth.service';
import { UsersService } from '../users/users.service';
import { Repository } from 'typeorm';
import { DataSource } from 'typeorm';
import { NotificationChannels } from '../entities/entities/NotificationChannels';
import { getRepositoryToken } from '@nestjs/typeorm';

describe('AuthService', () => {
  let service: AuthService;
  let usersService: { findByEmail: jest.Mock };
  let jwtService: { sign: jest.Mock };
  let channelRepo: Repository<NotificationChannels>;
  let dataSource: DataSource;

  const plainPassword = 'secret123';
  const user = {
    id: '1',
    name: 'Test User',
    email: 'test@example.com',
    password: '',
  };

  beforeEach(async () => {
    usersService = { findByEmail: jest.fn() };
    jwtService = { sign: jest.fn().mockReturnValue('signed.jwt.token') };
    channelRepo = { save: jest.fn() } as unknown as Repository<NotificationChannels>;
    dataSource = { createQueryRunner: jest.fn() } as unknown as DataSource;

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: usersService },
        { provide: JwtService, useValue: jwtService },
        { provide: getRepositoryToken(NotificationChannels), useValue: channelRepo },
        { provide: DataSource, useValue: dataSource },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('trả về accessToken + user khi đăng nhập đúng', async () => {
    user.password = await bcrypt.hash(plainPassword, 10);
    usersService.findByEmail.mockResolvedValue({ ...user });

    const result = await service.login({
      email: user.email,
      password: plainPassword,
    });

    expect(result.accessToken).toBe('signed.jwt.token');
    expect(result.tokenType).toBe('Bearer');
    expect(result.expiresIn).toBe(JWT_EXPIRES_IN_SECONDS);
    expect(result.user).toEqual({
      id: user.id,
      name: user.name,
      email: user.email,
      role: DEFAULT_USER_ROLE,
    });

    // Token được ký từ payload chứa userId + role
    expect(jwtService.sign).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: user.id,
        userId: user.id,
        email: user.email,
        role: DEFAULT_USER_ROLE,
      }),
    );
  });

  it('ném UnauthorizedException khi email không tồn tại', async () => {
    usersService.findByEmail.mockResolvedValue(null);

    await expect(
      service.login({ email: 'missing@example.com', password: plainPassword }),
    ).rejects.toThrow(UnauthorizedException);
    expect(jwtService.sign).not.toHaveBeenCalled();
  });

  it('ném UnauthorizedException khi sai mật khẩu', async () => {
    user.password = await bcrypt.hash(plainPassword, 10);
    usersService.findByEmail.mockResolvedValue({ ...user });

    await expect(
      service.login({ email: user.email, password: 'wrong-password' }),
    ).rejects.toThrow(UnauthorizedException);
    expect(jwtService.sign).not.toHaveBeenCalled();
  });

  it('me() trả về thông tin user từ payload đã xác thực', () => {
    const result = service.me({
      userId: '42',
      role: DEFAULT_USER_ROLE,
      name: 'Test User',
      email: 'test@example.com',
    });

    expect(result).toEqual({
      id: '42',
      name: 'Test User',
      email: 'test@example.com',
      role: DEFAULT_USER_ROLE,
    });
  });
});
