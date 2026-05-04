import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { TasksService } from './tasks.service';
import { Role } from '../common/enums/role.enum';
import { TaskStatus } from '../common/enums/task-status.enum';

describe('TasksService', () => {
  let service: TasksService;
  let repo: {
    create: jest.Mock;
    save: jest.Mock;
    createQueryBuilder: jest.Mock;
    findOne: jest.Mock;
    remove: jest.Mock;
  };

  const user = { sub: 10, email: 'u@test.com', role: Role.USER };
  const admin = { sub: 1, email: 'a@test.com', role: Role.ADMIN };

  beforeEach(() => {
    repo = {
      create: jest.fn((x: unknown) => x),
      save: jest.fn((x: unknown) => Promise.resolve(x)),
      createQueryBuilder: jest.fn(),
      findOne: jest.fn(),
      remove: jest.fn(),
    };
    service = new TasksService(repo as never);
  });

  it('create assigns userId', async () => {
    const task = { title: 'T', status: TaskStatus.TODO, userId: 10 };
    repo.save.mockResolvedValue({ id: 1, ...task, createdAt: new Date() });
    const out = await service.create(10, { title: 'T' });
    expect(repo.create).toHaveBeenCalledWith(
      expect.objectContaining({ userId: 10, title: 'T' }),
    );
    expect(out.userId).toBe(10);
  });

  it('findOne forbids other user task', async () => {
    repo.findOne.mockResolvedValue({
      id: 1,
      title: 'x',
      status: TaskStatus.TODO,
      userId: 99,
      createdAt: new Date(),
    });
    await expect(service.findOne(user, 1)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
  });

  it('findOne throws when missing', async () => {
    repo.findOne.mockResolvedValue(null);
    await expect(service.findOne(user, 404)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('findOne allows admin for foreign task', async () => {
    repo.findOne.mockResolvedValue({
      id: 1,
      title: 'x',
      status: TaskStatus.TODO,
      userId: 99,
      createdAt: new Date(),
    });
    const t = await service.findOne(admin, 1);
    expect(t.userId).toBe(99);
  });

  it('findAllForUser filters by user for non-admin', async () => {
    const qb = {
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    };
    repo.createQueryBuilder.mockReturnValue(qb);
    await service.findAllForUser(user, 1, 10);
    expect(qb.andWhere).toHaveBeenCalledWith('task.userId = :userId', {
      userId: 10,
    });
  });

  it('findAllForUser does not filter for admin', async () => {
    const qb = {
      orderBy: jest.fn().mockReturnThis(),
      skip: jest.fn().mockReturnThis(),
      take: jest.fn().mockReturnThis(),
      andWhere: jest.fn().mockReturnThis(),
      getManyAndCount: jest.fn().mockResolvedValue([[], 0]),
    };
    repo.createQueryBuilder.mockReturnValue(qb);
    await service.findAllForUser(admin, 1, 10);
    expect(qb.andWhere).not.toHaveBeenCalled();
  });
});
