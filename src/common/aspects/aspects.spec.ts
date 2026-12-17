import { BadRequestException, CallHandler, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { lastValueFrom, of } from 'rxjs';
import { HttpResponseTransformInterceptor } from './interceptors/http-response-transform.interceptor';
import { LoggingInterceptor } from './interceptors/logging.interceptor';
import { ParseUuidPipe } from './pipes/parse-uuid.pipe';
import { AppLoggerService } from '../logger/app-logger.service';

describe('AOP Aspects (Pipes & Interceptors)', () => {
  describe('ParseUuidPipe', () => {
    const pipe = new ParseUuidPipe();

    it('debe aceptar y normalizar un UUID válido en minúsculas', () => {
      const upper = '550E8400-E29B-41D4-A716-446655440001';
      expect(pipe.transform(upper)).toBe(upper.toLowerCase());
    });

    it('debe rechazar identificadores inválidos con BadRequestException', () => {
      expect(() => pipe.transform('no-es-uuid')).toThrow(BadRequestException);
    });
  });

  describe('HttpResponseTransformInterceptor', () => {
    it('debe envolver respuestas HTTP con metadatos de trazabilidad', async () => {
      const reflector = new Reflector();
      jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue({
        operation: 'REST_LIST_SAMPLES',
      });

      const interceptor = new HttpResponseTransformInterceptor(reflector);
      const mockContext = {
        getType: () => 'http',
        getHandler: () => (() => {}),
        getClass: () => class Dummy {},
        switchToHttp: () => ({
          getRequest: () => ({
            originalUrl: '/api/samples',
            headers: { 'x-request-id': 'trace-123' },
          }),
        }),
      } as unknown as ExecutionContext;

      const next: CallHandler = {
        handle: () => of([{ id: '1' }]),
      };

      const result = await lastValueFrom(
        interceptor.intercept(mockContext, next),
      );

      expect(result).toMatchObject({
        success: true,
        path: '/api/samples',
        operation: 'REST_LIST_SAMPLES',
        requestId: 'trace-123',
        data: [{ id: '1' }],
      });
    });

    it('debe dejar intactas las respuestas cuando el contexto es GraphQL', async () => {
      const interceptor = new HttpResponseTransformInterceptor(new Reflector());
      const gqlContext = {
        getType: () => 'graphql',
      } as unknown as ExecutionContext;
      const next: CallHandler = {
        handle: () => of({ id: 'abc' }),
      };

      const result = await lastValueFrom(
        interceptor.intercept(gqlContext, next),
      );
      expect(result).toEqual({ id: 'abc' });
    });
  });

  describe('LoggingInterceptor', () => {
    it('debe registrar entrada y salida sin alterar el flujo de respuesta', async () => {
      process.env.NODE_ENV = 'test';
      const logger = new AppLoggerService();
      const logSpy = jest.spyOn(logger, 'log').mockImplementation();
      const interceptor = new LoggingInterceptor(logger, new Reflector());

      const mockContext = {
        getType: () => 'http',
        getHandler: () => (() => {}),
        getClass: () => class Dummy {},
        switchToHttp: () => ({
          getRequest: () => ({
            method: 'GET',
            originalUrl: '/api/samples',
            ip: '127.0.0.1',
            headers: { 'x-request-id': 'req-abc' },
          }),
          getResponse: () => ({ statusCode: 200 }),
        }),
      } as unknown as ExecutionContext;

      const result = await lastValueFrom(
        interceptor.intercept(mockContext, { handle: () => of('ok') }),
      );

      expect(result).toBe('ok');
      expect(logSpy).toHaveBeenCalledTimes(2);
    });
  });
});
