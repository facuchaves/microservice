import { BadRequestException } from '@nestjs/common';
import { EntityService } from '../../src/entity/entity.service';
import {
  Repository,
  createConnection,
  getConnection,
  getRepository,
} from 'typeorm';
import { GenericEntity } from '../../src/entity/entities/generic-entity.entity';
import { EntityDto } from '../../src/entity/dtos/entity.dto';
import { CreateGenericEntityDto } from '../../src/entity/dtos/create-generic-entity.dto';
import { CreateGenericEntityResponseDto } from '../../src/entity/dtos/create-generic-entity.response.dto';
import { DeleteGenericEntityResponseDto } from '../../src/entity/dtos/delete-generic-entity.response.dto';
import { UpdateGenericEntityDto } from '../../src/entity/dtos/update-generic-entity.dto';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';
import { LocalDiskStorage } from '../../src/storage/local-disk.storage';
import { mkdtempSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

describe('Entity Service(Integration)', () => {
  let service: EntityService;
  let repository: Repository<GenericEntity>;
  let loadedEntity: EntityDto;

  const testConnectionName = 'testConnection';
  beforeAll(async () => {
    await createConnection({
      type: 'sqlite',
      database: ':memory:',
      dropSchema: true,
      entities: [GenericEntity],
      synchronize: true,
      logging: false,
      name: testConnectionName,
    });

    repository = getRepository(GenericEntity, testConnectionName);
    process.env.STORAGE_LOCAL_PATH = mkdtempSync(
      join(tmpdir(), 'entity-uploads-'),
    );
    process.env.STORAGE_PUBLIC_BASE_URL = 'http://storage.local/uploads';
    service = new EntityService(repository as any, new LocalDiskStorage());
    const preLoadEntity: CreateGenericEntityDto = buildCreateEntityDto({
      name: 'Pre-Loaded Entity Name',
      score: 10,
    });
    loadedEntity = await service.createNewEntity(preLoadEntity);
  });

  afterAll(async () => {
    await getConnection(testConnectionName).close();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('Query', () => {
    it('should return specific entity', async () => {
      expect(await service.getEntityById(loadedEntity.id)).toEqual(
        loadedEntity,
      );
    });

    it('should return list of entities', async () => {
      const allEntites = await service.getAllEntities();

      expect(allEntites).toHaveLength(1);
      expect(allEntites[0]).toEqual(loadedEntity);
    });

    it('should paginate, search, filter and sort entities', async () => {
      await service.createNewEntity(
        buildCreateEntityDto({
          name: 'Zeta',
          score: 90,
          status: EntityStatus.DRAFT,
          active: false,
        }),
      );
      await service.createNewEntity(
        buildCreateEntityDto({
          name: 'Alpha',
          score: 15,
          status: EntityStatus.ACTIVE,
          active: true,
        }),
      );

      const page = await service.listEntities({
        page: 1,
        limit: 1,
        sort: 'name',
        order: 'ASC',
      });
      expect(page.items).toHaveLength(1);
      expect(page.total).toBeGreaterThanOrEqual(3);
      expect(page.page).toBe(1);
      expect(page.limit).toBe(1);

      const searched = await service.listEntities({ q: 'Alpha' });
      expect(
        searched.items.every((item: any) => item.name.includes('Alpha')),
      ).toBe(true);

      const filtered = await service.listEntities({
        status: EntityStatus.DRAFT,
        active: false,
      });
      expect(
        filtered.items.every(
          (item: any) =>
            item.status === EntityStatus.DRAFT && item.active === false,
        ),
      ).toBe(true);
    });
  });

  describe('Create', () => {
    it('should create new entity with the full model', async () => {
      const entity = buildCreateEntityDto();

      const createGenericEntityResponseDto: CreateGenericEntityResponseDto =
        await service.createNewEntity(entity);
      const createdEntity = await service.getEntityById(
        createGenericEntityResponseDto.id,
      );

      expect(createGenericEntityResponseDto).toEqual(createdEntity);
      expect(createdEntity).toEqual({
        id: createGenericEntityResponseDto.id,
        name: entity.name,
        score: entity.score,
        description: entity.description,
        active: entity.active,
        status: entity.status,
        dueDate: entity.dueDate,
        contact: entity.contact,
        imageUrl: null,
      });
    });

    it('should reject invalid boolean, date and email', async () => {
      await expect(
        service.createNewEntity(buildCreateEntityDto({ active: 'yes' as any })),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.createNewEntity(
          buildCreateEntityDto({ dueDate: '31-12-2026' }),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);

      await expect(
        service.createNewEntity(
          buildCreateEntityDto({
            contact: { email: 'not-an-email' },
          }),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('Replace', () => {
    it('should replace an existing entity', async () => {
      const created = await service.createNewEntity(buildCreateEntityDto());
      const replacement = buildCreateEntityDto({
        name: 'Reemplazada',
        score: 12,
        active: false,
      });

      const replaced = await service.replaceEntityById(created.id, replacement);

      expect(replaced).toEqual({
        id: created.id,
        name: replacement.name,
        score: replacement.score,
        description: replacement.description,
        active: replacement.active,
        status: replacement.status,
        dueDate: replacement.dueDate,
        contact: replacement.contact,
        imageUrl: null,
      });
    });
  });

  describe('Update', () => {
    it('should update existing entity fields', async () => {
      const entity = buildCreateEntityDto();

      const createGenericEntityResponseDto: CreateGenericEntityResponseDto =
        await service.createNewEntity(entity);

      await service.editEntityById(createGenericEntityResponseDto.id, {
        name: 'Pepe test editado',
        status: EntityStatus.ARCHIVED,
        contact: { email: 'nuevo@example.com' },
      } as UpdateGenericEntityDto);

      const updatedEntity = await service.getEntityById(
        createGenericEntityResponseDto.id,
      );

      expect(updatedEntity.name).toEqual('Pepe test editado');
      expect(updatedEntity.status).toEqual(EntityStatus.ARCHIVED);
      expect(updatedEntity.contact.email).toEqual('nuevo@example.com');
    });

    it('should fail updating non-existing entity', async () => {
      const entity: UpdateGenericEntityDto = {
        name: 'Pepe test',
        score: 58,
      };

      await expect(service.editEntityById(-1, entity)).rejects.toThrow();
    });

    it('should patch a single field and reject an empty body', async () => {
      const created = await service.createNewEntity(buildCreateEntityDto());

      const patched = await service.patchEntityById(created.id, {
        active: false,
      });

      expect(patched.active).toBe(false);
      expect(patched.name).toBe(created.name);

      await expect(service.patchEntityById(created.id, {})).rejects.toThrow();
    });
  });

  describe('Image', () => {
    it('should upload and delete an image', async () => {
      const created = await service.createNewEntity(buildCreateEntityDto());
      const uploaded = await service.uploadEntityImage({
        entityId: created.id,
        filename: 'photo.png',
        mimeType: 'image/png',
        contentBase64: Buffer.from('fake-image').toString('base64'),
      });

      expect(uploaded.imageUrl).toContain(`entities/${created.id}/`);

      const deleted = await service.deleteEntityImage(created.id);
      expect(deleted.imageUrl).toBeNull();
    });

    it('should reject an invalid image type', async () => {
      const created = await service.createNewEntity(buildCreateEntityDto());

      await expect(
        service.uploadEntityImage({
          entityId: created.id,
          filename: 'notes.txt',
          mimeType: 'text/plain',
          contentBase64: Buffer.from('nope').toString('base64'),
        }),
      ).rejects.toThrow();
    });
  });

  describe('Delete', () => {
    it('should delete from database entity', async () => {
      const entity = buildCreateEntityDto();

      const createGenericEntityResponseDto: CreateGenericEntityResponseDto =
        await service.createNewEntity(entity);

      await service.deleteEntityById(createGenericEntityResponseDto.id);

      const res: EntityDto = await service.getEntityById(
        createGenericEntityResponseDto.id,
      );

      expect(res).toBeUndefined();
    });

    it('should reponse deleted=true on delete', async () => {
      const entity = buildCreateEntityDto();

      const createdEntityResponseDto: CreateGenericEntityResponseDto =
        await service.createNewEntity(entity);

      const deleteGenericEntityResponseDto: DeleteGenericEntityResponseDto =
        await service.deleteEntityById(createdEntityResponseDto.id);

      expect(deleteGenericEntityResponseDto).toEqual({ deleted: true });
    });
  });
});
