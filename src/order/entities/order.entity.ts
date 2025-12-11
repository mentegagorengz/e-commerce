import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
} from 'typeorm';

@Entity()
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @Column()
  userId: number;

  @Column('decimal', { precision: 12, scale: 2 })
  totalAmount: number;

  @Column({ default: 'PENDING' })
  status: string;

  @Column({ nullable: true })
  stripePaymentId: string;

  @CreateDateColumn()
  createdAt: Date;
}
