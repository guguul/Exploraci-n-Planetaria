import { Injectable, OnModuleInit } from '@nestjs/common';
import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import { AppLoggerService } from '../../common/logger/app-logger.service';
import { FilterSamplesDto } from '../dto/filter-samples.dto';
import { Sample } from '../entities/sample.entity';
import {
  DetectedProperty,
  ExplorationSector,
  SampleStatus,
} from '../enums/sample.enums';
import { ISampleRepository } from './sample-repository.interface';

/**
 * Muestras científicas iniciales cargadas automáticamente cuando el archivo
 * de almacenamiento todavía no existe en disco.
 */
const INITIAL_SEED_SAMPLES: Sample[] = [
  {
    id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Núcleo Cristalino de Torio-232',
    description:
      'Fragmento mineral traslúcido hallado en la ladera occidental con emisión gamma constante y red hexagonal anómala.',
    status: SampleStatus.Quarantined,
    detectedProperties: [
      DetectedProperty.Radioactive,
      DetectedProperty.Crystalline,
    ],
    collectionDate: '2026-12-09T09:15:00.000Z',
    sector: ExplorationSector.CRATER_NORTE,
    createdAt: '2026-12-09T09:20:00.000Z',
    updatedAt: '2026-12-09T09:20:00.000Z',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440002',
    title: 'Espora Bioluminiscente Abisal',
    description:
      'Colonia microbiana extremófila adherida a respiraderos hidrotermales profundos; exhibe metabolismo anaeróbico.',
    status: SampleStatus.Scanning,
    detectedProperties: [DetectedProperty.Organic],
    collectionDate: '2026-12-11T16:40:00.000Z',
    sector: ExplorationSector.ZONA_ABISAL,
    createdAt: '2026-12-11T16:45:00.000Z',
    updatedAt: '2026-12-12T10:10:00.000Z',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440003',
    title: 'Bolsa de Gas Metano-Silano',
    description:
      'Muestra presurizada extraída a 420 metros bajo la corteza basáltica; presenta alta reactividad térmica.',
    status: SampleStatus.Cataloged,
    detectedProperties: [
      DetectedProperty.Volatile,
      DetectedProperty.Organic,
    ],
    collectionDate: '2026-12-13T11:05:00.000Z',
    sector: ExplorationSector.SUBSUELO_ALPHA,
    createdAt: '2026-12-13T11:15:00.000Z',
    updatedAt: '2026-12-14T08:00:00.000Z',
  },
  {
    id: '550e8400-e29b-41d4-a716-446655440004',
    title: 'Residuo Basáltico Degradado',
    description:
      'Muestra sedimentaria inerte cuya actividad química cesó tras la fase inicial de descompresión controlada.',
    status: SampleStatus.Decommissioned,
    detectedProperties: [DetectedProperty.Crystalline],
    collectionDate: '2026-12-08T14:00:00.000Z',
    sector: ExplorationSector.CRATER_NORTE,
    createdAt: '2026-12-08T14:10:00.000Z',
    updatedAt: '2026-12-15T18:30:00.000Z',
  },
];

/**
 * Repositorio basado en caché en memoria sincronizada con un archivo JSON local.
 *
 * @description
 * Permite ejecutar el servidor sin bases de datos externas manteniendo persistencia
 * entre reinicios y garantizando escrituras secuenciales seguras mediante una cola de promesas.
 */
@Injectable()
export class JsonSampleRepository implements ISampleRepository, OnModuleInit {
  private samples: Sample[] = [];
  private readonly filePath: string;
  private readonly persistToDisk: boolean;
  private writeQueue: Promise<void> = Promise.resolve();

  /**
   * Construye el repositorio configurando la ruta del archivo JSON de respaldo.
   *
   * @param logger Servicio de logs para auditar la inicialización y persistencia.
   */
  constructor(private readonly logger: AppLoggerService) {
    this.persistToDisk = process.env.NODE_ENV !== 'test';
    const configuredPath = process.env.DATA_FILE_PATH ?? 'data/samples.json';
    this.filePath = path.resolve(process.cwd(), configuredPath);
  }

  /**
   * Carga las muestras existentes desde disco o inicializa el catálogo con datos base.
   */
  async onModuleInit(): Promise<void> {
    if (!this.persistToDisk) {
      this.samples = INITIAL_SEED_SAMPLES.map((sample) => ({
        ...sample,
        detectedProperties: [...sample.detectedProperties],
      }));
      return;
    }

    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Sample[];
      this.samples = Array.isArray(parsed) ? parsed : [];
      this.logger.log(
        `Catálogo cargado desde disco (${this.samples.length} muestras): ${this.filePath}`,
        JsonSampleRepository.name,
      );
    } catch {
      this.samples = INITIAL_SEED_SAMPLES.map((sample) => ({
        ...sample,
        detectedProperties: [...sample.detectedProperties],
      }));
      await this.flushToDisk();
      this.logger.log(
        `Archivo de datos inicializado con ${this.samples.length} muestras base en ${this.filePath}`,
        JsonSampleRepository.name,
      );
    }
  }

  /**
   * {@inheritDoc ISampleRepository.findAll}
   */
  async findAll(filter?: FilterSamplesDto): Promise<Sample[]> {
    const searchLower = filter?.search?.toLowerCase();

    return this.samples.filter((sample) => {
      if (filter?.status && sample.status !== filter.status) return false;
      if (filter?.sector && sample.sector !== filter.sector) return false;
      if (
        filter?.property &&
        !sample.detectedProperties.includes(filter.property)
      ) {
        return false;
      }
      if (searchLower) {
        const matchesTitle = sample.title.toLowerCase().includes(searchLower);
        const matchesDesc = sample.description
          .toLowerCase()
          .includes(searchLower);
        if (!matchesTitle && !matchesDesc) return false;
      }
      return true;
    });
  }

  /**
   * {@inheritDoc ISampleRepository.findById}
   */
  async findById(id: string): Promise<Sample | null> {
    const found = this.samples.find((item) => item.id === id);
    return found ? { ...found } : null;
  }

  /**
   * {@inheritDoc ISampleRepository.create}
   */
  async create(sample: Sample): Promise<Sample> {
    this.samples.unshift(sample);
    await this.flushToDisk();
    return { ...sample };
  }

  /**
   * {@inheritDoc ISampleRepository.update}
   */
  async update(id: string, updated: Sample): Promise<Sample | null> {
    const index = this.samples.findIndex((item) => item.id === id);
    if (index === -1) return null;

    this.samples[index] = updated;
    await this.flushToDisk();
    return { ...updated };
  }

  /**
   * {@inheritDoc ISampleRepository.delete}
   */
  async delete(id: string): Promise<Sample | null> {
    const index = this.samples.findIndex((item) => item.id === id);
    if (index === -1) return null;

    const [removed] = this.samples.splice(index, 1);
    await this.flushToDisk();
    return { ...removed };
  }

  /**
   * Encola y ejecuta de forma atómica la escritura del estado actual al archivo JSON.
   */
  private flushToDisk(): Promise<void> {
    if (!this.persistToDisk) return Promise.resolve();

    this.writeQueue = this.writeQueue.then(async () => {
      await fs.mkdir(path.dirname(this.filePath), { recursive: true });
      await fs.writeFile(
        this.filePath,
        JSON.stringify(this.samples, null, 2),
        'utf8',
      );
    });

    return this.writeQueue;
  }
}
