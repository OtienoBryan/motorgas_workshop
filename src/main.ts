import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { SecurityInterceptor } from './auth/security.interceptor';
import helmet from 'helmet';
import compression from 'compression';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Gzip response compression — large JSON lists shrink ~5-10x on the wire
  app.use(compression());

  // Security middleware
  app.use(helmet({
    hsts: { maxAge: 31536000, includeSubDomains: true },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        styleSrc: ["'self'"],
        scriptSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        imgSrc: ["'self'", "data:", "https:"],
      },
    },
    crossOriginEmbedderPolicy: false,
  }));
  
  // Global validation pipe
  app.useGlobalPipes(new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    transformOptions: {
      enableImplicitConversion: true,
    },
    disableErrorMessages: false,
  }));

  // Global security interceptor
  app.useGlobalInterceptors(new SecurityInterceptor());
  
  // Set global prefix for API routes
  app.setGlobalPrefix('api');
  
  // Enhanced CORS configuration
  app.enableCors({
    origin: (origin, callback) => {
      const allowedOrigins = [
        'http://localhost:3000',
        'http://localhost:3002',
        'http://localhost:3003', // staff check-in app (checkin/)
        'http://127.0.0.1:3003',
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:8080',
        'https://motorgas-workshop-admin.vercel.app',
        /\.vercel\.app$/,
        // Extra origins, e.g. a custom domain for the check-in app: CORS_EXTRA_ORIGINS=https://a.com,https://b.com
        ...(process.env.CORS_EXTRA_ORIGINS ?? '').split(',').map((o) => o.trim()).filter(Boolean),
      ];
      
      // Allow requests with no origin (mobile apps, Postman, etc.)
      if (!origin) return callback(null, true);
      
      const allowed = allowedOrigins.some(o =>
        typeof o === 'string' ? o === origin : o.test(origin)
      );
      if (allowed) {
        callback(null, true);
      } else {
        callback(new Error('Not allowed by CORS'));
      }
    },
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'user-id', 'X-Requested-With'],
    credentials: true,
    maxAge: 86400, // 24 hours
  });
  
  await app.listen(process.env.PORT ?? 3001);
  console.log(`🚀 Server running on http://localhost:${process.env.PORT ?? 3001}`);
  console.log(`🔒 Security features enabled: Helmet, CORS, Validation`);
}
bootstrap();
