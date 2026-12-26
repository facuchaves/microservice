import { Controller, Logger } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { EntityService } from './entity.service';
import { EntityDto } from './dtos/entity.dto';
import { CreateGenericEntityDto } from './dtos/create-generic-entity.dto';
import { CreateGenericEntityResponseDto } from './dtos/create-generic-entity.response.dto';
import { ReplaceGenericEntityDto } from './dtos/replace-generic-entity.dto';
import { PatchGenericEntityDto } from './dtos/patch-generic-entity.dto';
import { UpdateGenericEntityDto } from './dtos/update-generic-entity.dto';
import { UpdateGenericEntityResponseDto } from './dtos/update-generic-entity.response.dto';
import { DeleteGenericEntityResponseDto } from './dtos/delete-generic-entity.response.dto';
import { UploadEntityImageDto } from './dtos/upload-entity-image.dto';
import {
  ListEntitiesDto,
  ListEntitiesResponseDto,
} from './dtos/list-entities.dto';

@Controller('api')
export class EntityController {
  private readonly logger = new Logger(EntityController.name);
  constructor(private readonly entityService: EntityService) {}

  @MessagePattern({ cmd: 'get_all_entities' })
  getAllEntities(): Promise<EntityDto[]> {
    this.logger.log('Iniciando petición TCP: get_all_entities');
    return this.entityService.getAllEntities();
  }

  @MessagePattern({ cmd: 'list_entities' })
  async listEntities(
    @Payload() query: ListEntitiesDto,
  ): Promise<ListEntitiesResponseDto> {
    return this.entityService.listEntities(query);
  }

  @MessagePattern({ cmd: 'get_entity_by_id' })
  async getEntityById(entityId: number): Promise<EntityDto> {
    return this.entityService.getEntityById(entityId);
  }

  @MessagePattern({ cmd: 'create_entity' })
  async createEntity(
    @Payload() entityParam: CreateGenericEntityDto,
  ): Promise<CreateGenericEntityResponseDto> {
    return this.entityService.createNewEntity(entityParam);
  }

  @MessagePattern({ cmd: 'replace_entity' })
  async replaceEntity(
    @Payload()
    data: {
      entityId: number;
      entityParam: ReplaceGenericEntityDto;
    },
  ): Promise<EntityDto> {
    const { entityId, entityParam } = data;
    return this.entityService.replaceEntityById(entityId, entityParam);
  }

  @MessagePattern({ cmd: 'patch_entity' })
  async patchEntity(
    @Payload()
    data: {
      entityId: number;
      entityParam: PatchGenericEntityDto;
    },
  ): Promise<EntityDto> {
    const { entityId, entityParam } = data;
    return this.entityService.patchEntityById(entityId, entityParam);
  }

  @MessagePattern({ cmd: 'edit_entity' })
  async editEntity(
    @Payload() data: { entityId: number; entityParam: UpdateGenericEntityDto },
  ): Promise<UpdateGenericEntityResponseDto> {
    const { entityId, entityParam } = data;
    return this.entityService.editEntityById(entityId, entityParam);
  }

  @MessagePattern({ cmd: 'upload_entity_image' })
  async uploadEntityImage(
    @Payload() payload: UploadEntityImageDto,
  ): Promise<EntityDto> {
    return this.entityService.uploadEntityImage(payload);
  }

  @MessagePattern({ cmd: 'delete_entity_image' })
  async deleteEntityImage(entityId: number): Promise<EntityDto> {
    return this.entityService.deleteEntityImage(entityId);
  }

  @MessagePattern({ cmd: 'delete_entity_by_id' })
  async deleteEntity(
    entityId: number,
  ): Promise<DeleteGenericEntityResponseDto> {
    return this.entityService.deleteEntityById(entityId);
  }
}
