import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { PlansService } from './plans.service.js';
import {
  type UserSubscriptionDto,
  userSubscriptionSchema,
} from './dto/subscribe-plans.dto.js';
import { UserId } from '../common/decorators/user-id.decorator.js';
import { AuthGuard } from '../common/guards/auth.guard.js';

@Controller('plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  @Get()
  getPlans() {
    return this.plansService.getPlans();
  }

  // subscribe user to a plan
  @UseGuards(AuthGuard)
  @Post(':id/subscribe')
  subscribe(
    @UserId() userId: string,
    @Param('id') id: string,
    @Body({ schema: userSubscriptionSchema })
    subscribeUserDto: UserSubscriptionDto,
  ) {
    return this.plansService.subscribe(subscribeUserDto, id, userId);
  }
}
