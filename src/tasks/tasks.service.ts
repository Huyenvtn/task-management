import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Task } from './entities/task.entity';
import { CreateTaskDto } from './dto/create-task.dto';
import { UpdateTaskDto } from './dto/update-task.dto';
import { JwtPayload } from '../auth/interfaces/jwt-payload.interface';
import { Role } from '../common/enums/role.enum';
import { TaskStatus } from '../common/enums/task-status.enum';

@Injectable()
export class TasksService {
  constructor(
    @InjectRepository(Task)
    private readonly tasksRepo: Repository<Task>,
  ) {}

  async create(userId: number, dto: CreateTaskDto): Promise<Task> {
    const task = this.tasksRepo.create({
      title: dto.title,
      status: dto.status ?? TaskStatus.TODO,
      userId,
    });
    return this.tasksRepo.save(task);
  }

  async findAllForUser(
    user: JwtPayload,
    page = 1,
    limit = 10,
  ): Promise<{
    items: Task[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    const safePage = Math.max(1, page);
    const safeLimit = Math.min(100, Math.max(1, limit));
    const qb = this.tasksRepo
      .createQueryBuilder('task')
      .orderBy('task.createdAt', 'DESC')
      .skip((safePage - 1) * safeLimit)
      .take(safeLimit);

    if (user.role !== Role.ADMIN) {
      qb.andWhere('task.userId = :userId', { userId: user.sub });
    }

    const [items, total] = await qb.getManyAndCount();
    return {
      items,
      total,
      page: safePage,
      limit: safeLimit,
      totalPages: Math.ceil(total / safeLimit) || 0,
    };
  }

  async findOne(user: JwtPayload, id: number): Promise<Task> {
    const task = await this.tasksRepo.findOne({ where: { id } });
    if (!task) {
      throw new NotFoundException('Task not found');
    }
    if (user.role !== Role.ADMIN && task.userId !== user.sub) {
      throw new ForbiddenException('You cannot access this task');
    }
    return task;
  }

  async update(
    user: JwtPayload,
    id: number,
    dto: UpdateTaskDto,
  ): Promise<Task> {
    const task = await this.findOne(user, id);
    if (dto.title !== undefined) {
      task.title = dto.title;
    }
    if (dto.status !== undefined) {
      task.status = dto.status;
    }
    return this.tasksRepo.save(task);
  }

  async remove(user: JwtPayload, id: number): Promise<void> {
    const task = await this.findOne(user, id);
    await this.tasksRepo.remove(task);
  }
}
