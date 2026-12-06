import { Injectable, NotFoundException, ConflictException} from '@nestjs/common';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { Users } from '../entities/entities/Users';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';

/** Số round của bcrypt khi hash mật khẩu */
const BCRYPT_SALT_ROUNDS = 10;

@Injectable()
export class UsersService {
  constructor(
      @InjectRepository(Users)
      private readonly userRepo: Repository<Users>,
    ) {} 
    //createUserDto là biến dự theo bộ quy tắc mình đã khai báo CreateUserDto (ở create DTO)
  async create(createUserDto: CreateUserDto) {
    const existingUser = await this.userRepo.findOneBy({email: createUserDto.email});
    if(existingUser) {
      throw new ConflictException('Email already exists');
    }
    // Mật khẩu luôn được lưu dưới dạng bcrypt hash, không lưu plaintext.
    const newUser = this.userRepo.create({
      name: createUserDto.name,
      email: createUserDto.email,
      password: await bcrypt.hash(createUserDto.password, BCRYPT_SALT_ROUNDS),
    });
    const savedUser = await this.userRepo.save(newUser);

    // Không trả passwordHash về phía client.
    const { password: _password, ...safeUser } = savedUser;
    return safeUser;
  }

  findAll() {
    return this.userRepo.find();
  }

  findOne(id: string) {
    return this.userRepo.findOneBy({ id });
  }

  /** Tìm user theo email — dùng cho login */
  findByEmail(email: string) {
    return this.userRepo.findOneBy({ email });
  }

  async update(id: string, updateUserDto: UpdateUserDto) {

    //findOne này dùng của hàm ở trên
    const existingUser = await this.findOne(id);
    if (!existingUser) {
      throw new NotFoundException(`Không tìm thấy User với ID: ${id}`); // Trả về HTTP 404
    }

    if (updateUserDto.email && updateUserDto.email !== existingUser.email) {
      const emailTaken = await this.userRepo.findOneBy({ email: updateUserDto.email });
      if (emailTaken) {
        throw new ConflictException('Email mới đã được người khác sử dụng!');
      }
    }
    //Thay existingUser(data cũ) bằng updateUserDto
    Object.assign(existingUser, updateUserDto);
    // 4. Lưu lại (TypeORM tự biết đây là lệnh UPDATE vì user đã có sẵn id)
    return await this.userRepo.save(existingUser);;
  }

  /** Cập nhật tên hiển thị cho user đang đăng nhập (không cho sửa email/password) */
  async updateProfile(id: string, dto: UpdateProfileDto) {
    const existingUser = await this.findOne(id);
    if (!existingUser) {
      throw new NotFoundException(`Không tìm thấy User với ID: ${id}`);
    }

    existingUser.name = dto.name.trim();
    existingUser.updatedAt = new Date();
    const saved = await this.userRepo.save(existingUser);

    return {
      id: saved.id,
      name: saved.name,
      email: saved.email,
      role: 'user',
    };
  }

  remove(id: number) {
    return `This action removes a #${id} user`;
  }
}
