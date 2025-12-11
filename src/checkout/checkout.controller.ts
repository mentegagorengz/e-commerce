// src/checkout/checkout.controller.ts
import { Controller, Post, Body } from '@nestjs/common';
import { CheckoutService } from './checkout.service';
import { CreateCheckoutDto } from './dto/create-checkout.dto';

@Controller('checkout')
export class CheckoutController {
  constructor(private readonly checkoutService: CheckoutService) {}

  @Post()
  async createOrder(@Body() createOrderDto: CreateCheckoutDto) {
    const order = await this.checkoutService.checkout(createOrderDto);
    
    return {
      success: true,
      message: 'Checkout berhasil. Stok terkunci.',
      data: order,
    };
  }

  @Post('webhook')
  async simulateWebhook(@Body() body: { orderId: string }) {
    await this.checkoutService.confirmPayment(Number(body.orderId));
    return { success: true, message: 'Payment processed' };
  }
}