import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

/**
 * Middleware transversal encargado de garantizar que toda petición HTTP
 * (incluyendo REST y GraphQL) posea un identificador de correlación único.
 *
 * @description
 * Si el cliente no envía la cabecera `x-request-id`, genera un UUID v4,
 * lo adjunta al objeto `request` y lo expone en la cabecera de respuesta `X-Request-Id`
 * para facilitar el rastreo de trazas entre logs y clientes.
 */
@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  /**
   * Procesa la petición entrante inyectando el identificador de correlación.
   *
   * @param req Objeto de petición Express.
   * @param res Objeto de respuesta Express.
   * @param next Función para continuar la cadena de middlewares.
   */
  use(req: Request, res: Response, next: NextFunction): void {
    const incomingId = req.headers['x-request-id'];
    const requestId =
      typeof incomingId === 'string' && incomingId.trim().length > 0
        ? incomingId.trim()
        : randomUUID();

    req.headers['x-request-id'] = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  }
}
