import { NotFoundException } from '@nestjs/common';
import { AppLoggerService } from '../common/logger/app-logger.service';
import { Sample } from './entities/sample.entity';
import {
  DetectedProperty,
  ExplorationSector,
  SampleStatus,
} from './enums/sample.enums';
import { ISampleRepository } from './repositories/sample-repository.interface';
import { SamplesService } from './samples.service';

describe('SamplesService', () => {
  let service: SamplesService;
  let store: Sample[];

  const mockRepository: ISampleRepository = {
    findAll: async (filter) =>
      store.filter((s) => {
        if (filter?.status && s.status !== filter.status) return false;
        if (filter?.sector && s.sector !== filter.sector) return false;
        if (
          filter?.property &&
          !s.detectedProperties.includes(filter.property)
        ) {
          return false;
        }
        return true;
      }),
    findById: async (id) => store.find((s) => s.id === id) ?? null,
    create: async (sample) => {
      store.unshift(sample);
      return sample;
    },
    update: async (id, updated) => {
      const idx = store.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      store[idx] = updated;
      return updated;
    },
    delete: async (id) => {
      const idx = store.findIndex((s) => s.id === id);
      if (idx === -1) return null;
      const [removed] = store.splice(idx, 1);
      return removed;
    },
  };

  beforeEach(() => {
    process.env.NODE_ENV = 'test';
    store = [];
    const logger = new AppLoggerService();
    service = new SamplesService(mockRepository, logger);
  });

  it('debe crear, consultar, actualizar y eliminar una muestra correctamente', async () => {
    const created = await service.create({
      title: 'Cristal Voltaico Norte',
      description: 'Muestra cristalina altamente inestable con brillo azul.',
      status: SampleStatus.Quarantined,
      detectedProperties: [
        DetectedProperty.Crystalline,
        DetectedProperty.Volatile,
      ],
      collectionDate: '2026-12-10T12:00:00.000Z',
      sector: ExplorationSector.CRATER_NORTE,
    });

    expect(created.id).toBeDefined();
    expect(created.status).toBe(SampleStatus.Quarantined);

    const fetched = await service.findOne(created.id);
    expect(fetched.title).toBe('Cristal Voltaico Norte');

    const updated = await service.update(created.id, {
      status: SampleStatus.Cataloged,
    });
    expect(updated.status).toBe(SampleStatus.Cataloged);

    const stats = await service.getStats();
    expect(stats.total).toBe(1);
    expect(stats.cataloged).toBe(1);

    const deleted = await service.remove(created.id);
    expect(deleted.id).toBe(created.id);

    await expect(service.findOne(created.id)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('debe lanzar NotFoundException al intentar editar o eliminar un UUID inexistente', async () => {
    const missingId = '550e8400-e29b-41d4-a716-446655440099';
    await expect(
      service.update(missingId, { title: 'Nuevo título' }),
    ).rejects.toThrow(NotFoundException);
    await expect(service.remove(missingId)).rejects.toThrow(NotFoundException);
  });
});
