import { Module } from '@nestjs/common';
import { JsonSampleRepository } from './repositories/json-sample.repository';
import { SAMPLE_REPOSITORY_TOKEN } from './repositories/sample-repository.interface';
import { SamplesController } from './samples.controller';
import { SamplesResolver } from './samples.resolver';
import { SamplesService } from './samples.service';

/**
 * Módulo de dominio para la gestión del catálogo de muestras planetarias.
 *
 * @description
 * Agrupa el controlador REST, el resolver GraphQL, el servicio de negocio
 * y el proveedor de persistencia desacoplado mediante {@link SAMPLE_REPOSITORY_TOKEN}.
 */
@Module({
  controllers: [SamplesController],
  providers: [
    SamplesService,
    SamplesResolver,
    {
      provide: SAMPLE_REPOSITORY_TOKEN,
      useClass: JsonSampleRepository,
    },
  ],
  exports: [SamplesService],
})
export class SamplesModule {}
