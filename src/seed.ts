import 'reflect-metadata';
import { NestFactory } from '@nestjs/core';
import * as bcrypt from 'bcrypt';
import { AppModule } from './app.module';
import { Role } from './common/enums/role.enum';
import { UsersService } from './users/users.service';

const BCRYPT_ROUNDS = 12;

/** Change these constants for a different seeded admin (not read from .env). */
const DEFAULT_ADMIN_EMAIL = 'admin@example.com';
const DEFAULT_ADMIN_PASSWORD = 'ChangeMeAdmin123!';

/**
 * Idempotent: creates an admin if missing; promotes an existing user to admin if not already admin.
 *
 * Local: npm run build && npm run seed
 * Docker: docker compose exec api node dist/seed.js
 */
async function bootstrap() {
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn', 'log'],
  });
  try {
    const usersService = app.get(UsersService);
    const email = DEFAULT_ADMIN_EMAIL.trim().toLowerCase();
    const password = DEFAULT_ADMIN_PASSWORD;
    const existing = await usersService.findByEmail(email);
    if (existing) {
      if (existing.role !== Role.ADMIN) {
        await usersService.updateRole(existing.id, Role.ADMIN);
        console.log(`Seed: promoted to admin -> ${email}`);
      } else {
        console.log(
          `Seed: admin already exists -> ${email} (password unchanged)`,
        );
      }
    } else {
      const hash = await bcrypt.hash(password, BCRYPT_ROUNDS);
      await usersService.create(email, hash, Role.ADMIN);
      console.log(`Seed: created admin -> ${email}`);
    }
  } finally {
    await app.close();
  }
}

void bootstrap().catch((err: unknown) => {
  console.error(err);
  process.exit(1);
});
