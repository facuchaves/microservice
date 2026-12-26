import {
  BadRequestException,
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
import { toEntityDto } from './entity.mapper';
import { validateDto } from './entity.validation';

@Injectable()
export class EntityService {
  constructor(private genericEntityRepository: GenericEntityRepository) {}

  async getAllEntities(): Promise<EntityDto[]> {
    const entities = await this.genericEntityRepository.find();
    return entities.map(toEntityDto);
  }

  async getEntityById(entityIdToSearch: number): Promise<EntityDto> {
    const entity = await this.genericEntityRepository.findOne({
      where: { id: entityIdToSearch },
    });
    return entity ? toEntityDto(entity) : undefined;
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
    return toEntityDto(saved);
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
    return toEntityDto(saved);
  }

  async editEntityById(
    id: number,
    entityDto: UpdateGenericEntityDto,
  ): Promise<UpdateGenericEntityResponseDto> {
    await this.patchEntityById(id, entityDto);
    return { updated: true };
  }

  async deleteEntityById(
    entityId: number,
  ): Promise<DeleteGenericEntityResponseDto> {
    await this.genericEntityRepository.delete(entityId);

    const exists = await this.genericEntityRepository.findOne({
      where: { id: entityId },
    });

    return { deleted: !exists };
  }
}
