import {
  BadRequestException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GenericEntityRepository } from './entity.repository';
import { EntityDto } from './dtos/entity.dto';
import { CreateGenericEntityDto } from './dtos/create-generic-entity.dto';
import { ReplaceGenericEntityDto } from './dtos/replace-generic-entity.dto';
import { PatchGenericEntityDto } from './dtos/patch-generic-entity.dto';
import { UpdateGenericEntityDto } from './dtos/update-generic-entity.dto';
import { UpdateGenericEntityResponseDto } from './dtos/update-generic-entity.response.dto';
import { CreateGenericEntityResponseDto } from './dtos/create-generic-entity.response.dto';
import { DeleteGenericEntityResponseDto } from './dtos/delete-generic-entity.response.dto';
import { UploadEntityImageDto } from './dtos/upload-entity-image.dto';
import {
  ListEntitiesDto,
  ListEntitiesResponseDto,
} from './dtos/list-entities.dto';
import { toEntityDto } from './entity.mapper';
import { validateDto } from './entity.validation';
import { STORAGE_ADAPTER, StorageAdapter } from '../storage/storage.adapter';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

@Injectable()
export class EntityService {
  constructor(
    private genericEntityRepository: GenericEntityRepository,
    @Inject(STORAGE_ADAPTER) private readonly storage: StorageAdapter,
  ) {}

  private map(entity) {
    return toEntityDto(entity, this.storage);
  }

  async getAllEntities(): Promise<EntityDto[]> {
    const entities = await this.genericEntityRepository.find();
    return entities.map((entity) => this.map(entity));
  }

  async listEntities(
    query: ListEntitiesDto = {},
  ): Promise<ListEntitiesResponseDto> {
    const dto = await validateDto(ListEntitiesDto, query || {});
    const page = dto.page || 1;
    const limit = dto.limit || 10;
    const sort = dto.sort || 'name';
    const order = (dto.order || 'ASC').toUpperCase() as 'ASC' | 'DESC';
    const term = dto.q || dto.search;

    const qb = this.genericEntityRepository.createQueryBuilder('entity');

    if (term) {
      qb.andWhere('entity.name LIKE :term', { term: `%${term}%` });
    }
    if (dto.status) {
      qb.andWhere('entity.status = :status', { status: dto.status });
    }
    if (dto.active !== undefined) {
      qb.andWhere('entity.active = :active', { active: dto.active });
    }

    qb.orderBy(`entity.${sort}`, order)
      .skip((page - 1) * limit)
      .take(limit);

    const [entities, total] = await qb.getManyAndCount();

    return {
      items: entities.map((entity) => this.map(entity)),
      total,
      page,
      limit,
    };
  }

  async getEntityById(entityIdToSearch: number): Promise<EntityDto> {
    const entity = await this.genericEntityRepository.findOne({
      where: { id: entityIdToSearch },
    });
    return entity ? this.map(entity) : undefined;
  }

  async createNewEntity(
    newEntity: CreateGenericEntityDto,
  ): Promise<CreateGenericEntityResponseDto> {
    const dto = await validateDto(CreateGenericEntityDto, newEntity);
    const res = await this.genericEntityRepository.insert(dto);
    return this.getEntityById(res.identifiers[0].id);
  }

  async replaceEntityById(
    id: number,
    entityDto: ReplaceGenericEntityDto,
  ): Promise<EntityDto> {
    const dto = await validateDto(ReplaceGenericEntityDto, entityDto);
    const entity = await this.genericEntityRepository.findOne({
      where: { id },
    });

    if (!entity) {
      throw new NotFoundException(`Entity ${id} not found`);
    }

    entity.name = dto.name;
    entity.score = dto.score;
    entity.description = dto.description ?? null;
    entity.active = dto.active;
    entity.status = dto.status;
    entity.dueDate = dto.dueDate ?? null;
    entity.contact = {
      email: dto.contact.email,
      phone: dto.contact.phone ?? null,
    };

    const saved = await this.genericEntityRepository.save(entity);
    return this.map(saved);
  }

  async patchEntityById(
    id: number,
    entityDto: PatchGenericEntityDto,
  ): Promise<EntityDto> {
    if (!entityDto || Object.keys(entityDto).length === 0) {
      throw new BadRequestException('Patch body cannot be empty');
    }

    const dto = await validateDto(PatchGenericEntityDto, entityDto);
    const writableKeys = Object.keys(dto).filter(
      (key) => dto[key] !== undefined,
    );
    if (writableKeys.length === 0) {
      throw new BadRequestException('Patch body cannot be empty');
    }

    const entity = await this.genericEntityRepository.findOne({
      where: { id },
    });

    if (!entity) {
      throw new NotFoundException(`Entity ${id} not found`);
    }

    if (dto.name !== undefined) entity.name = dto.name;
    if (dto.score !== undefined) entity.score = dto.score;
    if (dto.description !== undefined) entity.description = dto.description;
    if (dto.active !== undefined) entity.active = dto.active;
    if (dto.status !== undefined) entity.status = dto.status;
    if (dto.dueDate !== undefined) entity.dueDate = dto.dueDate;
    if (dto.contact !== undefined) {
      entity.contact = {
        email: dto.contact.email ?? entity.contact.email,
        phone:
          dto.contact.phone !== undefined
            ? dto.contact.phone
            : entity.contact.phone,
      };
    }

    const saved = await this.genericEntityRepository.save(entity);
    return this.map(saved);
  }

  async editEntityById(
    id: number,
    entityDto: UpdateGenericEntityDto,
  ): Promise<UpdateGenericEntityResponseDto> {
    await this.patchEntityById(id, entityDto);
    return { updated: true };
  }

  async uploadEntityImage(payload: UploadEntityImageDto): Promise<EntityDto> {
    const dto = await validateDto(UploadEntityImageDto, payload);
    if (!ALLOWED_IMAGE_TYPES.includes(dto.mimeType)) {
      throw new BadRequestException('Unsupported image type');
    }

    const content = Buffer.from(dto.contentBase64, 'base64');
    if (!content.length || content.length > MAX_IMAGE_BYTES) {
      throw new BadRequestException('Invalid image size');
    }

    const entity = await this.genericEntityRepository.findOne({
      where: { id: dto.entityId },
    });
    if (!entity) {
      throw new NotFoundException(`Entity ${dto.entityId} not found`);
    }

    if (entity.imageKey) {
      await this.storage.delete(entity.imageKey);
    }

    const extension = dto.mimeType.split('/')[1];
    const key = `entities/${dto.entityId}/${Date.now()}.${extension}`;
    await this.storage.save(key, content, dto.mimeType);
    entity.imageKey = key;

    const saved = await this.genericEntityRepository.save(entity);
    return this.map(saved);
  }

  async deleteEntityImage(entityId: number): Promise<EntityDto> {
    const entity = await this.genericEntityRepository.findOne({
      where: { id: entityId },
    });
    if (!entity) {
      throw new NotFoundException(`Entity ${entityId} not found`);
    }

    if (entity.imageKey) {
      await this.storage.delete(entity.imageKey);
      entity.imageKey = null;
      await this.genericEntityRepository.save(entity);
    }

    return this.map(entity);
  }

  async deleteEntityById(
    entityId: number,
  ): Promise<DeleteGenericEntityResponseDto> {
    const entity = await this.genericEntityRepository.findOne({
      where: { id: entityId },
    });
    if (entity?.imageKey) {
      await this.storage.delete(entity.imageKey);
    }

    await this.genericEntityRepository.delete(entityId);

    const exists = await this.genericEntityRepository.findOne({
      where: { id: entityId },
    });

    return { deleted: !exists };
  }
}
