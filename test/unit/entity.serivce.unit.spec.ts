import { BadRequestException, NotFoundException } from '@nestjs/common';
import { EntityService } from '../../src/entity/entity.service';
import { GenericEntityRepository } from '../../src/entity/entity.repository';
import { EntityStatus } from '../../src/entity/entities/entity-status.enum';
import { buildCreateEntityDto } from '../helpers/entity.fixture';

describe('EntityService (unit)', () => {
  let service: EntityService;
  let repo: jest.Mocked<GenericEntityRepository>;
  let storage: {
    save: jest.Mock;
    delete: jest.Mock;
    getUrl: jest.Mock;
  };

  const storedEntity = {
    id: 1,
    name: 'A',
    score: 10,
    description: null,
    active: true,
    status: EntityStatus.DRAFT,
    dueDate: null,
    contact: { email: 'a@example.com', phone: null },
    imageKey: null,
  };

  beforeEach(() => {
    repo = {
      find: jest.fn(),
      findOne: jest.fn(),
      insert: jest.fn(),
      preload: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    } as any;

    storage = {
      save: jest.fn(),
      delete: jest.fn(),
      getUrl: jest.fn((key) => `http://storage.local/${key}`),
    };

    service = new EntityService(repo, storage as any);
    jest.clearAllMocks();
  });

  describe('getAllEntities', () => {
    it('should return all entities from repository', async () => {
      repo.find.mockResolvedValue([storedEntity] as any);

      const result = await service.getAllEntities();

      expect(repo.find).toHaveBeenCalled();
      expect(result[0]).toMatchObject({ id: 1, name: 'A', imageUrl: null });
    });
  });

  describe('getEntityById', () => {
    it('should return entity when it exists', async () => {
      repo.findOne.mockResolvedValue(storedEntity as any);

      const result = await service.getEntityById(1);

      expect(result).toMatchObject({ id: 1, name: 'A', imageUrl: null });
    });

    it('should return undefined when entity does not exist', async () => {
      repo.findOne.mockResolvedValue(undefined);

      const result = await service.getEntityById(99);

      expect(result).toBeUndefined();
    });
  });

  describe('createNewEntity', () => {
    it('should create entity and return the full model', async () => {
      repo.insert.mockResolvedValue({
        identifiers: [{ id: 10 }],
      } as any);
      repo.findOne.mockResolvedValue({ ...storedEntity, id: 10 } as any);

      const dto = buildCreateEntityDto({ name: 'Test', score: 5 });

      const result = await service.createNewEntity(dto);

      expect(repo.insert).toHaveBeenCalled();
      expect(result).toMatchObject({ id: 10, name: 'A', imageUrl: null });
    });

    it('should reject an invalid enum', async () => {
      await expect(
        service.createNewEntity(
          buildCreateEntityDto({ status: 'NOPE' as EntityStatus }),
        ),
      ).rejects.toBeInstanceOf(BadRequestException);
    });
  });

  describe('replaceEntityById', () => {
    it('should replace the full entity without using id from the payload', async () => {
      const current = { ...storedEntity };
      repo.findOne.mockResolvedValue(current as any);
      repo.save.mockImplementation(async (entity) => entity as any);

      const payload = buildCreateEntityDto({
        name: 'Replaced',
        score: 77,
      });
      const result = await service.replaceEntityById(1, {
        ...payload,
        id: 99,
      } as any);

      expect(result.name).toBe('Replaced');
      expect(result.score).toBe(77);
      expect(result.id).toBe(1);
    });

    it('should reject a replace with missing fields', async () => {
      await expect(
        service.replaceEntityById(1, { name: 'Solo nombre' } as any),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it('should fail replacing a missing entity', async () => {
      repo.findOne.mockResolvedValue(undefined);

      await expect(
        service.replaceEntityById(99, buildCreateEntityDto()),
      ).rejects.toBeInstanceOf(NotFoundException);
    });
  });

  describe('editEntityById', () => {
    it('should fail editing a missing entity', async () => {
      repo.findOne.mockResolvedValue(undefined);

      await expect(
        service.editEntityById(1, { name: 'New' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(repo.save).not.toHaveBeenCalled();
    });

    it('should save entity and return updated true when entity exists', async () => {
      const entity = { ...storedEntity };
      repo.findOne.mockResolvedValue(entity as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.editEntityById(1, { name: 'New' });

      expect(repo.save).toHaveBeenCalled();
      expect(result).toEqual({ updated: true });
    });
  });

  describe('patchEntityById', () => {
    it('should reject an empty patch', async () => {
      await expect(service.patchEntityById(1, {})).rejects.toBeInstanceOf(
        BadRequestException,
      );
    });

    it('should update only contact', async () => {
      const entity = { ...storedEntity, contact: { ...storedEntity.contact } };
      repo.findOne.mockResolvedValue(entity as any);
      repo.save.mockImplementation(async (value) => value as any);

      const result = await service.patchEntityById(1, {
        contact: { email: 'patch@example.com' },
      });

      expect(result.contact.email).toBe('patch@example.com');
      expect(result.name).toBe(storedEntity.name);
    });
  });

  describe('deleteEntityById', () => {
    it('should return deleted true when entity no longer exists', async () => {
      repo.findOne.mockResolvedValue(null);

      const result = await service.deleteEntityById(1);

      expect(repo.delete).toHaveBeenCalledWith(1);
      expect(result).toEqual({ deleted: true });
    });

    it('should return deleted false when entity still exists', async () => {
      repo.findOne.mockResolvedValue({ id: 1 } as any);

      const result = await service.deleteEntityById(1);

      expect(result).toEqual({ deleted: false });
    });
  });
});
