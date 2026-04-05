import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExternalEvent } from '../external-events/entities/external-event.entity';
import { Workspace } from '../workspaces/entities/workspace.entity';
import { MercadoPagoService } from './mercadopago.service';

@Module({
  imports: [TypeOrmModule.forFeature([ExternalEvent, Workspace])],
  providers: [MercadoPagoService],
  exports: [MercadoPagoService],
})
export class MercadoPagoModule {}
