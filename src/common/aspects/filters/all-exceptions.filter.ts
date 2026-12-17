import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { GraphQLError } from 'graphql';
import { AppLoggerService } from '../../logger/app-logger.service';
import { extractRequestMeta } from '../utils/execution-context.helper';

/**
 * Estructura de error normalizada devuelta por la API REST.
 */
export interface HttpErrorResponse {
  /** Siempre `false` en respuestas de error. */
  success: false;
  /** Código de estado HTTP resultante. */
  statusCode: number;
  /** Marca de tiempo ISO 8601 del fallo. */
  timestamp: string;
  /** Ruta solicitada. */
  path: string;
  /** Identificador de correlación de la petición. */
  requestId: string;
  /** Tipo corto o nombre de la excepción. */
  error: string;
  /** Mensaje o lista de mensajes descriptivos del error. */
  message: string | string[];
}

/**
 * Filtro global de excepciones (AOP Error-Handling Aspect).
 *
 * @description
 * Intercepta cualquier error lanzado en la aplicación —tanto en rutas REST como
 * en resolvers GraphQL—, registra la anomalía en el sistema centralizado de logs
 * y transforma la salida en un formato uniforme y seguro para el cliente.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  /**
   * Inicializa el filtro global con acceso al logger del servidor.
   *
   * @param logger Servicio de registro estructurado.
   */
  constructor(private readonly logger: AppLoggerService) {}

  /**
   * Captura y procesa la excepción según el protocolo de entrada.
   *
   * @param exception Excepción lanzada durante el ciclo de la petición.
   * @param host Contexto de argumentos de NestJS.
   * @returns En HTTP escribe la respuesta JSON; en GraphQL propaga un {@link GraphQLError}.
   */
  catch(exception: unknown, host: ArgumentsHost): unknown {
    const meta = extractRequestMeta(host);
    const { statusCode, errorName, message } =
      this.normalizeException(exception);

    const logText = `[${meta.protocol}] ${meta.target} | status=${statusCode} | error=${errorName} | message=${Array.isArray(message) ? message.join('; ') : message} | trace=${meta.requestId}`;

    if (statusCode >= HttpStatus.INTERNAL_SERVER_ERROR) {
      const stack = exception instanceof Error ? exception.stack : undefined;
      this.logger.error(logText, stack, AllExceptionsFilter.name);
    } else {
      this.logger.warn(logText, AllExceptionsFilter.name);
    }

    if (meta.protocol === 'GRAPHQL') {
      return new GraphQLError(
        Array.isArray(message) ? message.join(' | ') : message,
        {
          extensions: {
            code: errorName.toUpperCase().replace(/\s+/g, '_'),
            statusCode,
            requestId: meta.requestId,
            details: message,
          },
        },
      );
    }

    if (meta.res) {
      const payload: HttpErrorResponse = {
        success: false,
        statusCode,
        timestamp: new Date().toISOString(),
        path: meta.req?.originalUrl ?? meta.req?.url ?? '/',
        requestId: meta.requestId,
        error: errorName,
        message,
      };
      meta.res.status(statusCode).json(payload);
    }

    return undefined;
  }

  /**
   * Normaliza excepciones HTTP de NestJS y errores nativos inesperados.
   *
   * @param exception Excepción capturada.
   * @returns Código HTTP, nombre del error y mensaje descriptivo.
   */
  private normalizeException(exception: unknown): {
    statusCode: number;
    errorName: string;
    message: string | string[];
  } {
    if (exception instanceof HttpException) {
      const statusCode = exception.getStatus();
      const response = exception.getResponse();

      if (typeof response === 'string') {
        return {
          statusCode,
          errorName: exception.name,
          message: response,
        };
      }

      if (typeof response === 'object' && response !== null) {
        const body = response as Record<string, unknown>;
        return {
          statusCode,
          errorName:
            typeof body.error === 'string' ? body.error : exception.name,
          message:
            (body.message as string | string[] | undefined) ??
            exception.message,
        };
      }

      return {
        statusCode,
        errorName: exception.name,
        message: exception.message,
      };
    }

    if (exception instanceof Error) {
      return {
        statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
        errorName: 'InternalServerError',
        message:
          process.env.NODE_ENV === 'production'
            ? 'Ocurrió un error interno en el servidor.'
            : exception.message,
      };
    }

    return {
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorName: 'UnknownError',
      message: 'Error inesperado al procesar la solicitud.',
    };
  }
}
