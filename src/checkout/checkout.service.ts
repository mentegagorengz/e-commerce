// src/checkout/checkout.service.ts
import {
  Injectable,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { CreateCheckoutDto } from './dto/create-checkout.dto';
import { Inventory } from '../inventory/entities/inventory.entity';
import { Order } from '../order/entities/order.entity';
import { Product } from '../product/entities/product.entity';

@Injectable()
export class CheckoutService {
  constructor(
    private dataSource: DataSource,
    @InjectQueue('order-queue') private orderQueue: Queue,
  ) {}

  async checkout(dto: CreateCheckoutDto) {
    const queryRunner = this.dataSource.createQueryRunner();

    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const sortedItems = dto.items.sort((a, b) => a.productId - b.productId);

      let totalAmount = 0;

      for (const item of sortedItems) {
        const inventory = await queryRunner.manager
          .createQueryBuilder(Inventory, 'inventory')
          .setLock('pessimistic_write')
          .where('inventory.productId = :id', { id: item.productId })
          .getOne();

        if (!inventory) {
          throw new BadRequestException(`Product ID ${item.productId} tidak ditemukan.`);
        }

        if (inventory.quantity < item.qty) {
          throw new ConflictException(
            `Stok habis untuk Product ID ${item.productId}. Sisa: ${inventory.quantity}, Minta: ${item.qty}`
          );
        }

        inventory.quantity -= item.qty;
        
        await queryRunner.manager.save(inventory);

        const product = await queryRunner.manager.findOne(Product, { where: { id: item.productId } });
        
        if (!product) {
          throw new BadRequestException(`Product ID ${item.productId} tidak ditemukan di database.`);
        }

        totalAmount += Number(product.price) * item.qty;
      }

      const order = new Order();
      order.userId = dto.userId;
      order.totalAmount = totalAmount;
      order.status = 'PENDING';

      const savedOrder = await queryRunner.manager.save(Order, order);

      await queryRunner.commitTransaction();

      await this.orderQueue.add(
        'check-payment-status',
        { orderId: savedOrder.id },
        { delay: 10000 }
      );

      console.log(`⏲️ Timer 10 detik dimulai untuk Order ${savedOrder.id}`);

      return savedOrder;
    } catch (err) {
      await queryRunner.rollbackTransaction();

      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async confirmPayment(orderId: number) {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const order = await queryRunner.manager.findOne(Order, { 
        where: { id: orderId },
        lock: { mode: 'pessimistic_write' }
      });

      if (!order) throw new BadRequestException('Order tidak ditemukan');

      if (order.status === 'CANCELLED') {
        throw new BadRequestException('Telat Bos! Order sudah dibatalkan otomatis.');
      }

      if (order.status === 'PAID') {
        return { message: 'Order sudah lunas sebelumnya.' };
      }

      order.status = 'PAID';
      order.stripePaymentId = 'pay_' + Math.random().toString(36).substring(7);
      
      await queryRunner.manager.save(order);
      await queryRunner.commitTransaction();

      console.log(`💰 PEMBAYARAN DITERIMA: Order ${orderId} lunas!`);
      return order;

    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }
}
