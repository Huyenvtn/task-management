import {
  Controller,
  Get,
  INestApplication,
  Module,
  ValidationPipe,
} from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import type { Server } from 'http';
import request from 'supertest';
import { API_GLOBAL_PREFIX } from './../src/config/api-prefix';

/** Minimal controller only for e2e smoke (not registered in AppModule). */
@Controller('e2e-ping')
class E2ePingController {
  @Get()
  ping() {
    return { status: 'ok' };
  }
}

@Module({ controllers: [E2ePingController] })
class E2ePingModule {}

describe('App bootstrap (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [E2ePingModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix(API_GLOBAL_PREFIX);
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it(`GET /${API_GLOBAL_PREFIX}/e2e-ping`, () => {
    return request(app.getHttpServer() as Server)
      .get(`/${API_GLOBAL_PREFIX}/e2e-ping`)
      .expect(200)
      .expect({
        status: 'ok',
      });
  });
});
