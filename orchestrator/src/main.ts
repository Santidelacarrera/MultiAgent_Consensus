import 'reflect-metadata';
import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { AppConfig } from './config';
import { applySecurityHeaders } from './api/security_headers';
import { CONFIG } from './tokens';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule.register(), { bodyParser: false });
  app.useBodyParser('json', { limit: '12mb' });
  applySecurityHeaders(app);
  app.enableShutdownHooks();
  const { port } = app.get<AppConfig>(CONFIG);
  await app.listen(port, '0.0.0.0');
  new Logger('Orchestrator').log(`MultiAgent Consensus orchestrator escuchando en :${port}`);
}

bootstrap().catch((e) => {
  console.error(e);
  process.exit(1);
});
