import { /*CacheModule,*/ Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { GenericEntity } from './entities/generic-entity.entity';
import { EntityController } from './entity.controller';
import { GenericEntityRepository } from './entity.repository';
import { EntityService } from './entity.service';
import { STORAGE_ADAPTER } from '../storage/storage.adapter';
import { createStorageAdapter } from '../storage/storage.factory';

@Module({
  imports: [
    TypeOrmModule.forFeature([GenericEntity]),
    Repository,
    GenericEntity,
    GenericEntityRepository,
    // CacheModule.register(),
  ],
  controllers: [EntityController],
  providers: [
    EntityService,
    {
      provide: STORAGE_ADAPTER,
      useFactory: createStorageAdapter,
    },
  ],
  exports: [TypeOrmModule],
})
export class EntityModule {}
