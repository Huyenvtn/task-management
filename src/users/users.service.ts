import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from '../common/enums/role.enum';
import { User } from './entities/user.entity';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User)
    private readonly usersRepo: Repository<User>,
  ) {}

  async findByEmail(email: string): Promise<User | null> {
    return this.usersRepo.findOne({ where: { email: email.toLowerCase() } });
  }

  async findById(id: number): Promise<User | null> {
    return this.usersRepo.findOne({ where: { id } });
  }

  async create(
    email: string,
    passwordHash: string,
    role: Role = Role.USER,
  ): Promise<User> {
    const user = this.usersRepo.create({
      email: email.toLowerCase(),
      password: passwordHash,
      role,
    });
    return this.usersRepo.save(user);
  }

  async updateRole(
    id: number,
    role: Role,
  ): Promise<{
    id: number;
    email: string;
    role: Role;
    createdAt: Date;
  }> {
    const user = await this.findById(id);
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.role === Role.ADMIN && role === Role.USER) {
      const adminCount = await this.usersRepo.count({
        where: { role: Role.ADMIN },
      });
      if (adminCount <= 1) {
        throw new BadRequestException('Cannot demote the only administrator');
      }
    }
    user.role = role;
    const saved = await this.usersRepo.save(user);
    return {
      id: saved.id,
      email: saved.email,
      role: saved.role,
      createdAt: saved.createdAt,
    };
  }
}
