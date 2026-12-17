import { ConsoleLogger, Injectable, LogLevel } from '@nestjs/common';
import * as fs from 'node:fs';
import * as path from 'node:path';

/**
 * Servicio centralizado de registro de eventos (Logs) del servidor.
 *
 * @description
 * Extiende {@link ConsoleLogger} para emitir trazas estructuradas en consola y,
 * cuando está habilitado mediante variables de entorno, persistirlas en un archivo
 * de log dentro del directorio configurado (`LOG_DIR`).
 */
@Injectable()
export class AppLoggerService extends ConsoleLogger {
  private readonly writeToFile: boolean;
  private readonly logFilePath: string;
  private readonly minLevelPriority: number;

  private static readonly LEVEL_PRIORITY: Record<LogLevel, number> = {
    verbose: 0,
    debug: 1,
    log: 2,
    warn: 3,
    error: 4,
    fatal: 5,
  };

  /**
   * Inicializa el servicio de logs leyendo la configuración de entorno.
   */
  constructor() {
    super('PlanetaryServer');
    this.writeToFile =
      (process.env.LOG_TO_FILE ?? 'true').toLowerCase() === 'true' &&
      process.env.NODE_ENV !== 'test';

    const logDir = path.resolve(process.cwd(), process.env.LOG_DIR ?? 'logs');
    this.logFilePath = path.join(logDir, 'server.log');

    const configuredLevel = (process.env.LOG_LEVEL ?? 'debug') as LogLevel;
    this.minLevelPriority =
      AppLoggerService.LEVEL_PRIORITY[configuredLevel] ??
      AppLoggerService.LEVEL_PRIORITY.debug;

    if (this.writeToFile) {
      fs.mkdirSync(logDir, { recursive: true });
    }
  }

  /**
   * Registra un mensaje informativo estándar.
   *
   * @param message Contenido del evento a registrar.
   * @param context Contexto o módulo emisor del mensaje.
   */
  override log(message: unknown, context?: string): void {
    if (!this.shouldLog('log')) return;
    super.log(message, context ?? this.context ?? 'Application');
    this.persist('INFO', message, context);
  }

  /**
   * Registra un error crítico junto con su traza de pila opcional.
   *
   * @param message Descripción del fallo ocurrido.
   * @param trace Pila de llamadas (stack trace) o detalle técnico.
   * @param context Contexto donde ocurrió el error.
   */
  override error(message: unknown, trace?: string, context?: string): void {
    if (!this.shouldLog('error')) return;
    super.error(message, trace, context ?? this.context ?? 'Application');
    const fullMessage = trace ? `${String(message)} | stack=${trace}` : message;
    this.persist('ERROR', fullMessage, context);
  }

  /**
   * Registra una advertencia operativa o de validación.
   *
   * @param message Descripción de la advertencia.
   * @param context Contexto emisor.
   */
  override warn(message: unknown, context?: string): void {
    if (!this.shouldLog('warn')) return;
    super.warn(message, context ?? this.context ?? 'Application');
    this.persist('WARN', message, context);
  }

  /**
   * Registra información detallada útil para depuración.
   *
   * @param message Detalle de depuración.
   * @param context Contexto emisor.
   */
  override debug(message: unknown, context?: string): void {
    if (!this.shouldLog('debug')) return;
    super.debug(message, context ?? this.context ?? 'Application');
    this.persist('DEBUG', message, context);
  }

  /**
   * Registra eventos de granularidad muy fina.
   *
   * @param message Mensaje detallado.
   * @param context Contexto emisor.
   */
  override verbose(message: unknown, context?: string): void {
    if (!this.shouldLog('verbose')) return;
    super.verbose(message, context ?? this.context ?? 'Application');
    this.persist('VERBOSE', message, context);
  }

  /**
   * Evalúa si un nivel de severidad supera el umbral configurado.
   *
   * @param level Nivel de log a evaluar.
   * @returns `true` si el evento debe emitirse.
   */
  private shouldLog(level: LogLevel): boolean {
    return AppLoggerService.LEVEL_PRIORITY[level] >= this.minLevelPriority;
  }

  /**
   * Escribe una línea estructurada en el archivo de logs del servidor.
   *
   * @param level Etiqueta de severidad (`INFO`, `WARN`, `ERROR`, etc.).
   * @param message Mensaje principal del registro.
   * @param context Origen lógico del mensaje.
   */
  private persist(level: string, message: unknown, context?: string): void {
    if (!this.writeToFile) return;

    const timestamp = new Date().toISOString();
    const resolvedContext = context ?? this.context ?? 'Application';
    const serialized =
      typeof message === 'string' ? message : JSON.stringify(message);
    const line = `${timestamp} [${level}] [${resolvedContext}] ${serialized}\n`;

    fs.promises.appendFile(this.logFilePath, line, 'utf8').catch(() => {
      // Evita que un fallo de E/S en disco interrumpa el flujo de las peticiones.
    });
  }
}
