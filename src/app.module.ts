import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { PrismaModule } from './prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { RestaurantModule } from './restaurant/restaurant.module';
import { OrderModule } from './order/order.module';
import { R2Module } from './r2/r2.module';

@Module({
  imports: [PrismaModule, AuthModule, RestaurantModule, OrderModule, R2Module],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
