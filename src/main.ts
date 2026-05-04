import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import type { Response } from 'express';
import { WINSTON_MODULE_NEST_PROVIDER } from 'nest-winston';
import { AppModule } from './app.module';
import { API_GLOBAL_PREFIX } from './config/api-prefix';

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { bufferLogs: true });
  app.useLogger(app.get(WINSTON_MODULE_NEST_PROVIDER));
  app.setGlobalPrefix(API_GLOBAL_PREFIX);

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  const swagger = new DocumentBuilder()
    .setTitle('Task Management API')
    .setDescription(
      'REST API for user-scoped tasks with JWT, refresh tokens, roles, and Swagger.',
    )
    .setVersion('1.0')
    .addBearerAuth(
      { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
      'access-token',
    )
    .build();
  const document = SwaggerModule.createDocument(app, swagger);
  /** Full path (prefix included); avoids relying on Swagger's `useGlobalPrefix` + internal `app.config`. */
  SwaggerModule.setup(`${API_GLOBAL_PREFIX}/docs`, app, document);

  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/docs', (_req, res: Response) => {
    res.redirect(302, `/${API_GLOBAL_PREFIX}/docs`);
  });

  const port = process.env.PORT ?? 3000;
  await app.listen(port);
}
void bootstrap();
