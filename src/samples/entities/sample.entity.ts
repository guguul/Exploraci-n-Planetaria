import { Field, ID, Int, ObjectType } from '@nestjs/graphql';
import {
  DetectedProperty,
  ExplorationSector,
  SampleStatus,
} from '../enums/sample.enums';

/**
 * Entidad principal que representa una muestra geológica o anomalía biológica
 * catalogada por la base científica de exploración planetaria.
 */
@ObjectType({
  description:
    'Muestra geológica o anomalía biológica recolectada en un sector del planeta.',
})
export class Sample {
  /** Identificador único universal (UUID v4) de la muestra. */
  @Field(() => ID, {
    description: 'Identificador único universal (UUID v4) de la muestra.',
  })
  id!: string;

  /** Título breve identificativo de la muestra o anomalía. */
  @Field(() => String, {
    description: 'Título descriptivo de la muestra.',
  })
  title!: string;

  /** Descripción técnica detallada de la composición o hallazgo. */
  @Field(() => String, {
    description: 'Descripción científica de la muestra.',
  })
  description!: string;

  /** Estado actual dentro del protocolo científico de análisis. */
  @Field(() => SampleStatus, {
    description: 'Estado actual de la muestra.',
  })
  status!: SampleStatus;

  /** Conjunto de propiedades detectadas durante el análisis preliminar. */
  @Field(() => [DetectedProperty], {
    description: 'Propiedades físico-biológicas detectadas en la muestra.',
  })
  detectedProperties!: DetectedProperty[];

  /** Fecha y hora de recolección en formato ISO 8601. */
  @Field(() => String, {
    description: 'Fecha de recolección de la muestra en formato ISO 8601.',
  })
  collectionDate!: string;

  /** Sector o bioma del planeta donde se realizó el hallazgo. */
  @Field(() => ExplorationSector, {
    description: 'Sector o bioma de exploración planetaria.',
  })
  sector!: ExplorationSector;

  /** Marca de tiempo ISO 8601 de creación del registro en el servidor. */
  @Field(() => String, {
    description: 'Fecha de registro en el sistema.',
  })
  createdAt!: string;

  /** Marca de tiempo ISO 8601 de la última modificación del registro. */
  @Field(() => String, {
    description: 'Fecha de última actualización del registro.',
  })
  updatedAt!: string;
}

/**
 * Resumen estadístico agregado del catálogo de muestras por estado y sector.
 */
@ObjectType({
  description: 'Métricas agregadas del inventario de muestras planetarias.',
})
export class SampleStats {
  /** Número total de muestras registradas. */
  @Field(() => Int)
  total!: number;

  /** Cantidad de muestras en estado `Quarantined`. */
  @Field(() => Int)
  quarantined!: number;

  /** Cantidad de muestras en estado `Scanning`. */
  @Field(() => Int)
  scanning!: number;

  /** Cantidad de muestras en estado `Cataloged`. */
  @Field(() => Int)
  cataloged!: number;

  /** Cantidad de muestras en estado `Decommissioned`. */
  @Field(() => Int)
  decommissioned!: number;
}
