import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Job } from 'bullmq';
import { DataSource } from 'typeorm';
import { Order } from '../order/entities/order.entity';
import { Inventory } from '../inventory/entities/inventory.entity';

@Processor('order-queue')
export class PaymentTimeoutProcessor extends WorkerHost {
  constructor(private dataSource: DataSource) {
    super();
  }

  async process(job: Job<{ orderId: number }>) {
    console.log(`⏳ Timer Habis! Mengecek Order ID: ${job.data.orderId}`);

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const order = await queryRunner.manager.findOne(Order, {
        where: { id: job.data.orderId },
        lock: { mode: 'pessimistic_write' },
      });

      if (!order) {
        console.log('Order tidak ditemukan (Aneh).');
        return;
      }

      if (order.status === 'PENDING') {
        console.log(
          `❌ Order ${order.id} expired. Membatalkan dan mengembalikan stok...`,
        );

        order.status = 'CANCELLED';
        await queryRunner.manager.save(order);

        await queryRunner.manager.increment(
          Inventory,
          { productId: 1 },
          'quantity',
          1,
        );

        console.log(`✅ Stok dikembalikan untuk Order ${order.id}`);
      } else {
        console.log(
          `✅ Aman. Order ${order.id} statusnya sudah ${order.status}. Tidak perlu dibatalkan.`,
        );
      }

      await queryRunner.commitTransaction();
    } catch (error) {
      console.error('Gagal memproses timeout:', error);
      await queryRunner.rollbackTransaction();
    } finally {
      await queryRunner.release();
    }
  }
}
