import { Injectable, UnauthorizedException, BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { UsersService } from '../users/users.service';
import { NotificationChannels } from '../entities/entities/NotificationChannels';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import type {
  AuthenticatedUser,
  JwtPayload,
} from './interfaces/jwt-payload.interface';

/** Thời hạn JWT: 15 phút */
export const JWT_EXPIRES_IN_SECONDS = 15 * 60;

/**
 * Bảng `nestping.users` hiện chưa có cột `role` nên mọi user dùng role mặc định.
 * Khi bổ sung cột role vào DB, chỉ cần đổi hàm này.
 */
export const DEFAULT_USER_ROLE = 'user';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: string;
}

export interface LoginResult {
  accessToken: string;
  tokenType: 'Bearer';
  /** Thời hạn token (giây) */
  expiresIn: number;
  user: AuthUser;
}

/** Alias giữ tên cũ cho các chỗ đã import `LoginResult` */
export type LoginResponse = LoginResult;

@Injectable()
export class AuthService {
  constructor(
    private readonly usersService: UsersService,
    private readonly jwtService: JwtService,
    @InjectRepository(NotificationChannels)
    private readonly channelRepo: Repository<NotificationChannels>,
    private readonly dataSource: DataSource,
  ) {}

  async login(loginDto: LoginDto): Promise<LoginResult> {
    const user = await this.usersService.findByEmail(loginDto.email);

    // Dùng chung thông báo cho cả "không tồn tại" và "sai mật khẩu" để không lộ thông tin user.
    if (!user) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }

    
    const isPasswordValid = await bcrypt.compare(loginDto.password, user.password);
    if (!isPasswordValid) {
      throw new UnauthorizedException('Email hoặc mật khẩu không đúng.');
    }

    const role = DEFAULT_USER_ROLE;
    const payload: JwtPayload = {
      sub: user.id,
      userId: user.id,
      name: user.name,
      email: user.email,
      role,
    };

    //.sign = ký xác nhận accessToken này hợp lệ, accessToken lưu 1 chuỗi dài JWT gồm 3 phần

    const accessToken = this.jwtService.sign(payload);

    return {

      accessToken,
      //cách gửi token
      tokenType: 'Bearer',
      //thời gian token sống
      expiresIn: JWT_EXPIRES_IN_SECONDS,
      //tên hiển thị tt người dùng
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role,
      },
    };
  }

  /**
   * Đăng ký user mới: kiểm tra mật khẩu khớp, tạo user + default email channel
   * trong cùng một transaction. Nếu channel creation fails, registration sẽ rollback.
   */
  async register(registerDto: RegisterDto): Promise<{ message: string }> {
    if (registerDto.password !== registerDto.confirmPassword) {
      throw new BadRequestException('Mật khẩu xác nhận không khớp.');
    }

    // Use a transaction to ensure user creation + default channel creation are atomic
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Create the user
      const user = await this.usersService.create({
        name: registerDto.name,
        email: registerDto.email,
        password: registerDto.password,
      });

      // Create default EMAIL channel with name "Primary Email"
      const now = new Date();
      const defaultChannel = this.channelRepo.create({
        userId: user.id,
        name: 'Primary Email',
        type: 'EMAIL',
        destination: registerDto.email,
        config: null,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      });

      await queryRunner.manager.save(defaultChannel);

      await queryRunner.commitTransaction();
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }

    return { message: 'Đăng ký thành công. Bạn có thể đăng nhập ngay bây giờ.' };
  }

  /** Thông tin user hiện tại lấy từ payload của JWT */
  me(user: AuthenticatedUser): AuthUser {
    return {
      id: user.userId,
      name: user.name,
      email: user.email,
      role: user.role,
    };
  }
}
