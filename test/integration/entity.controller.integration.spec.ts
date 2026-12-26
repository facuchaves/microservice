import { Test, TestingModule } from '@nestjs/testing';
import { INestMicroservice } from '@nestjs/common';
import {
  ClientProxy,
  ClientProxyFactory,
  Transport,
} from '@nestjs/microservices';

import { EntityController } from '../../src/entity/entity.controller';
import { EntityService } from '../../src/entity/entity.service';

describe('EntityController (integration)', () => {
  let app: INestMicroservice;
  let client: ClientProxy;

  const entityServiceMock = {
    getAllEntities: jest.fn(),
    getEntityById: jest.fn(),
    listEntities: jest.fn(),
    createNewEntity: jest.fn(),
    replaceEntityById: jest.fn(),
    patchEntityById: jest.fn(),
    editEntityById: jest.fn(),
    uploadEntityImage: jest.fn(),
    deleteEntityImage: jest.fn(),
    deleteEntityById: jest.fn(),
  };

  beforeAll(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EntityController],
      providers: [
        {
          provide: EntityService,
          useValue: entityServiceMock,
        },
      ],
    }).compile();

    app = module.createNestMicroservice({
      transport: Transport.TCP,
    });

    await new Promise<void>((resolve) => {
      app.listen(() => resolve());
    });

    client = ClientProxyFactory.create({
      transport: Transport.TCP,
    });
  });

  afterAll(async () => {
    await app.close();
    await client.close();
  });

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should handle get_all_entities message', async () => {
    entityServiceMock.getAllEntities.mockResolvedValue([{ id: 1 }, { id: 2 }]);

    const result = await client
      .send({ cmd: 'get_all_entities' }, {})
      .toPromise();

    expect(entityServiceMock.getAllEntities).toHaveBeenCalled();
    expect(result).toEqual([{ id: 1 }, { id: 2 }]);
  });

  it('should handle list_entities message', async () => {
    entityServiceMock.listEntities.mockResolvedValue({
      items: [{ id: 1 }],
      total: 1,
      page: 1,
      limit: 10,
    });

    const result = await client
      .send({ cmd: 'list_entities' }, { page: 1, limit: 10 })
      .toPromise();

    expect(entityServiceMock.listEntities).toHaveBeenCalledWith({
      page: 1,
      limit: 10,
    });
    expect(result.total).toBe(1);
  });

  it('should handle get_entity_by_id message', async () => {
    entityServiceMock.getEntityById.mockResolvedValue({ id: 1 });

    const result = await client
      .send({ cmd: 'get_entity_by_id' }, 1)
      .toPromise();

    expect(entityServiceMock.getEntityById).toHaveBeenCalledWith(1);
    expect(result).toEqual({ id: 1 });
  });

  it('should handle create_entity message', async () => {
    entityServiceMock.createNewEntity.mockResolvedValue({
      id: 10,
      name: 'Test',
      score: 5,
    });

    const payload = {
      name: 'Test',
      score: 5,
      active: true,
      status: 'ACTIVE',
      contact: { email: 'test@example.com' },
    };

    const result = await client
      .send({ cmd: 'create_entity' }, payload)
      .toPromise();

    expect(entityServiceMock.createNewEntity).toHaveBeenCalledWith(payload);
    expect(result).toEqual({
      id: 10,
      name: 'Test',
      score: 5,
    });
  });

  it('should handle replace_entity message', async () => {
    entityServiceMock.replaceEntityById.mockResolvedValue({
      id: 1,
      name: 'Replaced',
    });

    const payload = {
      entityId: 1,
      entityParam: {
        name: 'Replaced',
        score: 8,
        active: true,
        status: 'ACTIVE',
        contact: { email: 'replace@example.com' },
      },
    };

    const result = await client
      .send({ cmd: 'replace_entity' }, payload)
      .toPromise();

    expect(entityServiceMock.replaceEntityById).toHaveBeenCalledWith(
      1,
      payload.entityParam,
    );
    expect(result).toEqual({ id: 1, name: 'Replaced' });
  });

  it('should handle patch_entity message', async () => {
    entityServiceMock.patchEntityById.mockResolvedValue({
      id: 1,
      active: false,
    });

    const payload = {
      entityId: 1,
      entityParam: { active: false },
    };

    const result = await client
      .send({ cmd: 'patch_entity' }, payload)
      .toPromise();

    expect(entityServiceMock.patchEntityById).toHaveBeenCalledWith(1, {
      active: false,
    });
    expect(result).toEqual({ id: 1, active: false });
  });

  it('should handle edit_entity message', async () => {
    entityServiceMock.editEntityById.mockResolvedValue({ updated: true });

    const payload = {
      entityId: 1,
      entityParam: { name: 'Updated' },
    };

    const result = await client
      .send({ cmd: 'edit_entity' }, payload)
      .toPromise();

    expect(entityServiceMock.editEntityById).toHaveBeenCalledWith(1, {
      name: 'Updated',
    });
    expect(result).toEqual({ updated: true });
  });

  it('should handle upload_entity_image message', async () => {
    entityServiceMock.uploadEntityImage.mockResolvedValue({
      id: 1,
      imageUrl: 'http://storage.local/entities/1/a.png',
    });

    const payload = {
      entityId: 1,
      filename: 'a.png',
      mimeType: 'image/png',
      contentBase64: 'ZmFrZQ==',
    };

    const result = await client
      .send({ cmd: 'upload_entity_image' }, payload)
      .toPromise();

    expect(entityServiceMock.uploadEntityImage).toHaveBeenCalledWith(payload);
    expect(result.imageUrl).toContain('entities/1/');
  });

  it('should handle delete_entity_by_id message', async () => {
    entityServiceMock.deleteEntityById.mockResolvedValue({ deleted: true });

    const result = await client
      .send({ cmd: 'delete_entity_by_id' }, 1)
      .toPromise();

    expect(entityServiceMock.deleteEntityById).toHaveBeenCalledWith(1);
    expect(result).toEqual({ deleted: true });
  });
});
