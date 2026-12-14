import { NestExpressApplication } from '@nestjs/platform-express';

/**
 * Cabeceras de seguridad mínimas para una API JSON (sin dependencias extra).
 * Las rutas que necesitan una CSP propia (p. ej. /dashboard) la fijan en su controlador.
 */
export function applySecurityHeaders(app: NestExpressApplication): void {
  app.disable('x-powered-by');
  app.use((_req: unknown, res: { setHeader(name: string, value: string): void }, next: () => void) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin');
    next();
  });
}
