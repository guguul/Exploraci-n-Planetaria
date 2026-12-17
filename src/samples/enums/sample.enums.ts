import { registerEnumType } from '@nestjs/graphql';

/**
 * Estados posibles dentro del ciclo de cuarentena y análisis de una muestra planetaria.
 */
export enum SampleStatus {
  /** Muestra recién ingresada aislada por protocolo de bioseguridad. */
  Quarantined = 'Quarantined',
  /** Muestra sometida a espectrometría y análisis estructural. */
  Scanning = 'Scanning',
  /** Muestra verificada, clasificada e indexada en el catálogo científico. */
  Cataloged = 'Cataloged',
  /** Muestra descartada o retirada del archivo activo. */
  Decommissioned = 'Decommissioned',
}

/**
 * Propiedades físicas, químicas o biológicas detectables en una muestra.
 */
export enum DetectedProperty {
  /** Emite radiación ionizante o presenta isótopos inestables. */
  Radioactive = 'Radioactive',
  /** Contiene compuestos de carbono o biomarcadores celulares. */
  Organic = 'Organic',
  /** Estructura mineral ordenada o retícula cristalina anómala. */
  Crystalline = 'Crystalline',
  /** Alta reactividad química o volatilidad bajo presión atmosférica estándar. */
  Volatile = 'Volatile',
}

/**
 * Sectores o biomas planetarios autorizados para la recolección de muestras.
 */
export enum ExplorationSector {
  /** Región polar de impacto con depósitos minerales expuestos. */
  CRATER_NORTE = 'Cráter Norte',
  /** Cavernas subterráneas profundas con anomalías térmicas. */
  SUBSUELO_ALPHA = 'Subsuelo Alpha',
  /** Fosa oceánica de alta presión con actividad biológica extrema. */
  ZONA_ABISAL = 'Zona Abisal',
}

registerEnumType(SampleStatus, {
  name: 'SampleStatus',
  description: 'Estado actual de procesamiento de la muestra planetaria.',
});

registerEnumType(DetectedProperty, {
  name: 'DetectedProperty',
  description: 'Propiedades físico-biológicas detectadas en la muestra.',
});

registerEnumType(ExplorationSector, {
  name: 'ExplorationSector',
  description: 'Sector o bioma planetario donde se recolectó la muestra.',
});

/**
 * Mapa de alias aceptados para normalizar nombres de sectores enviados por REST.
 */
const SECTOR_ALIAS_MAP: Record<string, ExplorationSector> = {
  CRATER_NORTE: ExplorationSector.CRATER_NORTE,
  'CRÁTER NORTE': ExplorationSector.CRATER_NORTE,
  'CRATER NORTE': ExplorationSector.CRATER_NORTE,
  SUBSUELO_ALPHA: ExplorationSector.SUBSUELO_ALPHA,
  'SUBSUELO ALPHA': ExplorationSector.SUBSUELO_ALPHA,
  ZONA_ABISAL: ExplorationSector.ZONA_ABISAL,
  'ZONA ABISAL': ExplorationSector.ZONA_ABISAL,
};

/**
 * Normaliza un valor de sector recibido en formato legible o clave de enum GraphQL.
 *
 * @param value Valor crudo recibido en la petición.
 * @returns El valor canónico de {@link ExplorationSector} si coincide, o el valor original.
 */
export function normalizeSectorInput(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  const normalized = value.trim().toUpperCase();
  return SECTOR_ALIAS_MAP[normalized] ?? value.trim();
}
