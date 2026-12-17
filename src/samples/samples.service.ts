import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { AppLoggerService } from '../common/logger/app-logger.service';
import { CreateSampleDto } from './dto/create-sample.dto';
import { FilterSamplesDto } from './dto/filter-samples.dto';
import { UpdateSampleDto } from './dto/update-sample.dto';
import { Sample, SampleStats } from './entities/sample.entity';
import { SampleStatus } from './enums/sample.enums';
import {
  ISampleRepository,
  SAMPLE_REPOSITORY_TOKEN,
} from './repositories/sample-repository.interface';

/**
 * Servicio de lógica de negocio para la gestión de muestras geológicas
 * y anomalías biológicas planetarias.
 *
 * @description
 * Centraliza las operaciones CRUD compartidas entre la capa REST y la capa GraphQL,
 * garantizando consistencia en las reglas de negocio, marcas de tiempo y logs de dominio.
 */
@Injectable()
export class SamplesService {
  /**
   * Inicializa el servicio inyectando el repositorio de persistencia y el logger.
   *
   * @param repository Implementación de almacenamiento de muestras.
   * @param logger Servicio centralizado de registro de eventos.
   */
  constructor(
    @Inject(SAMPLE_REPOSITORY_TOKEN)
    private readonly repository: ISampleRepository,
    private readonly logger: AppLoggerService,
  ) {}

  /**
   * Lista las muestras registradas aplicando filtros opcionales.
   *
   * @param filter Criterios opcionales de estado, sector, propiedad o texto.
   * @returns Arreglo de muestras ordenadas según el catálogo.
   */
  async findAll(filter?: FilterSamplesDto): Promise<Sample[]> {
    const items = await this.repository.findAll(filter);
    this.logger.debug(
      `Consulta de catálogo ejecutada: ${items.length} muestra(s) encontrada(s).`,
      SamplesService.name,
    );
    return items;
  }

  /**
   * Obtiene una muestra específica por su identificador único.
   *
   * @param id Identificador UUID de la muestra.
   * @returns Entidad {@link Sample} correspondiente.
   * @throws {NotFoundException} Si no existe ninguna muestra con el ID indicado.
   */
  async findOne(id: string): Promise<Sample> {
    const sample = await this.repository.findById(id);
    if (!sample) {
      this.logger.warn(
        `Muestra no encontrada al consultar id=${id}`,
        SamplesService.name,
      );
      throw new NotFoundException(
        `No se encontró ninguna muestra registrada con el identificador '${id}'.`,
      );
    }
    return sample;
  }

  /**
   * Crea y cataloga una nueva muestra planetaria generando su UUID y marcas de tiempo.
   *
   * @param dto Datos validados de la nueva muestra.
   * @returns La muestra recién creada.
   */
  async create(dto: CreateSampleDto): Promise<Sample> {
    const now = new Date().toISOString();
    const newSample: Sample = {
      id: randomUUID(),
      title: dto.title,
      description: dto.description,
      status: dto.status,
      detectedProperties: [...dto.detectedProperties],
      collectionDate: new Date(dto.collectionDate).toISOString(),
      sector: dto.sector,
      createdAt: now,
      updatedAt: now,
    };

    const created = await this.repository.create(newSample);
    this.logger.log(
      `Muestra creada id=${created.id} | title="${created.title}" | sector="${created.sector}" | status=${created.status}`,
      SamplesService.name,
    );
    return created;
  }

  /**
   * Actualiza parcialmente una muestra existente y registra cambios de estado.
   *
   * @param id Identificador UUID de la muestra a modificar.
   * @param dto Campos a actualizar.
   * @returns La muestra actualizada.
   * @throws {NotFoundException} Si la muestra no existe en el catálogo.
   */
  async update(id: string, dto: UpdateSampleDto): Promise<Sample> {
    const existing = await this.findOne(id);
    const previousStatus = existing.status;

    const updatedSample: Sample = {
      ...existing,
      title: dto.title ?? existing.title,
      description: dto.description ?? existing.description,
      status: dto.status ?? existing.status,
      detectedProperties: dto.detectedProperties
        ? [...dto.detectedProperties]
        : existing.detectedProperties,
      collectionDate: dto.collectionDate
        ? new Date(dto.collectionDate).toISOString()
        : existing.collectionDate,
      sector: dto.sector ?? existing.sector,
      updatedAt: new Date().toISOString(),
    };

    const saved = await this.repository.update(id, updatedSample);
    if (!saved) {
      throw new NotFoundException(
        `No se encontró ninguna muestra registrada con el identificador '${id}'.`,
      );
    }

    if (previousStatus !== saved.status) {
      this.logger.log(
        `Transición de estado en muestra id=${id}: ${previousStatus} -> ${saved.status}`,
        SamplesService.name,
      );
    } else {
      this.logger.log(
        `Muestra actualizada id=${id} | title="${saved.title}"`,
        SamplesService.name,
      );
    }

    return saved;
  }

  /**
   * Elimina permanentemente una muestra del inventario científico.
   *
   * @param id Identificador UUID de la muestra a eliminar.
   * @returns La muestra que fue eliminada.
   * @throws {NotFoundException} Si el identificador no existe.
   */
  async remove(id: string): Promise<Sample> {
    const deleted = await this.repository.delete(id);
    if (!deleted) {
      this.logger.warn(
        `Intento de eliminación sobre muestra inexistente id=${id}`,
        SamplesService.name,
      );
      throw new NotFoundException(
        `No se encontró ninguna muestra registrada con el identificador '${id}'.`,
      );
    }

    this.logger.log(
      `Muestra eliminada id=${deleted.id} | title="${deleted.title}"`,
      SamplesService.name,
    );
    return deleted;
  }

  /**
   * Calcula estadísticas agregadas del catálogo por estado operativo.
   *
   * @returns Objeto {@link SampleStats} con conteos totales y por estado.
   */
  async getStats(): Promise<SampleStats> {
    const all = await this.repository.findAll();

    return {
      total: all.length,
      quarantined: all.filter((s) => s.status === SampleStatus.Quarantined)
        .length,
      scanning: all.filter((s) => s.status === SampleStatus.Scanning).length,
      cataloged: all.filter((s) => s.status === SampleStatus.Cataloged).length,
      decommissioned: all.filter(
        (s) => s.status === SampleStatus.Decommissioned,
      ).length,
    };
  }
}
