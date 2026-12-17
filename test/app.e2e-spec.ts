import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';

describe('Planetary Samples Server (e2e - Web UI, REST & GraphQL)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    process.env.NODE_ENV = 'test';
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
        transformOptions: { enableImplicitConversion: true },
      }),
    );
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET / debe servir la interfaz web HTML y sus activos estáticos', async () => {
    const res = await request(app.getHttpServer()).get('/').expect(200);
    expect(res.text).toContain('Catálogo de Muestras Planetarias');
    expect(res.headers['x-request-id']).toBeDefined();

    await request(app.getHttpServer()).get('/styles.css').expect(200);
    await request(app.getHttpServer()).get('/app.js').expect(200);
    await request(app.getHttpServer()).get('/planet-viewer.js').expect(200);
    await request(app.getHttpServer())
      .get('/models/planetmodel.glb')
      .expect(200);
    await request(app.getHttpServer())
      .get('/images/space-backdrop.jpg')
      .expect(200);
    await request(app.getHttpServer())
      .get('/vendor/three/build/three.module.js')
      .expect(200);
  });

  it('Flujo completo CRUD vía API REST con validación y aspectos AOP', async () => {
    const listRes = await request(app.getHttpServer())
      .get('/api/samples')
      .expect(200);

    expect(listRes.body.success).toBe(true);
    expect(listRes.body.operation).toBe('REST_LIST_SAMPLES');
    expect(Array.isArray(listRes.body.data)).toBe(true);
    expect(listRes.body.data.length).toBeGreaterThanOrEqual(4);

    const createRes = await request(app.getHttpServer())
      .post('/api/samples')
      .send({
        title: 'Anomalía Térmica Abisal',
        description:
          'Filamento orgánico con emisión de calor y partículas volátiles.',
        status: 'Quarantined',
        detectedProperties: ['Organic', 'Volatile'],
        collectionDate: '2026-12-16T10:30:00.000Z',
        sector: 'Zona Abisal',
      })
      .expect(201);

    const created = createRes.body.data;
    expect(created.id).toBeDefined();
    expect(created.sector).toBe('Zona Abisal');

    await request(app.getHttpServer())
      .get(`/api/samples/${created.id}`)
      .expect(200);

    const patchRes = await request(app.getHttpServer())
      .patch(`/api/samples/${created.id}`)
      .send({ status: 'Cataloged' })
      .expect(200);

    expect(patchRes.body.data.status).toBe('Cataloged');

    await request(app.getHttpServer())
      .delete(`/api/samples/${created.id}`)
      .expect(200);

    await request(app.getHttpServer())
      .get(`/api/samples/${created.id}`)
      .expect(404);
  });

  it('REST debe rechazar UUID inválido y datos fuera de esquema', async () => {
    const badUuidRes = await request(app.getHttpServer())
      .get('/api/samples/id-invalido')
      .expect(400);

    expect(badUuidRes.body.success).toBe(false);

    await request(app.getHttpServer())
      .post('/api/samples')
      .send({
        title: 'A',
        description: 'corta',
        status: 'InvalidStatus',
        detectedProperties: [],
        collectionDate: 'not-a-date',
        sector: 'Marte',
      })
      .expect(400);
  });

  it('Flujo completo CRUD vía API GraphQL', async () => {
    const createMutation = `
      mutation {
        createSample(input: {
          title: "Mineral Subterráneo Alpha"
          description: "Formación cristalina radioactiva hallada en grieta profunda."
          status: Scanning
          detectedProperties: [Crystalline, Radioactive]
          collectionDate: "2026-12-16T14:00:00.000Z"
          sector: SUBSUELO_ALPHA
        }) {
          id
          title
          status
          detectedProperties
          sector
        }
      }
    `;

    const createRes = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: createMutation })
      .expect(200);

    expect(createRes.body.errors).toBeUndefined();
    const created = createRes.body.data.createSample;
    expect(created.id).toBeDefined();
    expect(created.sector).toBe('SUBSUELO_ALPHA');

    const queryById = `
      query {
        sample(id: "${created.id}") {
          id
          title
          status
        }
      }
    `;
    const getRes = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: queryById })
      .expect(200);

    expect(getRes.body.data.sample.title).toBe('Mineral Subterráneo Alpha');

    const updateMutation = `
      mutation {
        updateSample(id: "${created.id}", input: { status: Cataloged }) {
          id
          status
        }
      }
    `;
    const updateRes = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: updateMutation })
      .expect(200);

    expect(updateRes.body.data.updateSample.status).toBe('Cataloged');

    const removeMutation = `
      mutation {
        removeSample(id: "${created.id}") {
          id
        }
      }
    `;
    const removeRes = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: removeMutation })
      .expect(200);

    expect(removeRes.body.data.removeSample.id).toBe(created.id);

    const missingRes = await request(app.getHttpServer())
      .post('/graphql')
      .send({ query: queryById })
      .expect(200);

    expect(missingRes.body.errors).toBeDefined();
    expect(missingRes.body.errors[0].extensions.statusCode).toBe(404);
  });
});
