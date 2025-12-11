// src/checkout/checkout.module.ts
import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CheckoutService } from './checkout.service';
import { CheckoutController } from './checkout.controller';
import { PaymentTimeoutProcessor } from './payment-timeout.processor';
import { Inventory } from '../inventory/entities/inventory.entity';
import { Order } from '../order/entities/order.entity';
import { Product } from '../product/entities/product.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Inventory, Order, Product]),
    BullModule.registerQueue({
      name: 'order-queue',
    }),
  ],
  controllers: [CheckoutController],
  providers: [CheckoutService, PaymentTimeoutProcessor],
})
export class CheckoutModule {}
