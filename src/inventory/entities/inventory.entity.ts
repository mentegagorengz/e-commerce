import { Entity, PrimaryColumn, Column, UpdateDateColumn } from 'typeorm';

@Entity()
export class Inventory {
  @PrimaryColumn()
  productId: number;

  @Column()
  quantity: number;

  @UpdateDateColumn()
  lastUpdated: Date;
}