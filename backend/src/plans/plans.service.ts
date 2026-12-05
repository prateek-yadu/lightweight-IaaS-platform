import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { DatabaseService } from '../database/database.service.js';
import { UserSubscriptionDto } from './dto/subscribe-plans.dto.js';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PlansService {
  constructor(private readonly databaseService: DatabaseService) {}
  async getPlans() {
    // connect to pool
    const pool = await this.databaseService.connectToPool();

    const plans = await pool.query(
      'SELECT id, price, specs, type, validity_days FROM plans',
    );

    if (plans.rowCount == 0) {
      throw new NotFoundException('No plan found.');
    }

    return { plans: plans.rows };
  }

  // subscribe user a plan
  async subscribe(
    userSubscriptionDto: UserSubscriptionDto,
    planId: string,
    userId: string,
  ) {
    // connect to pool
    const pool = await this.databaseService.connectToPool();

    // check if plan exists
    const planExists = await pool.query(
      `SELECT id, validity_days FROM plans WHERE id = $1`,
      [planId],
    );

    // get server ip and os name
    const server = await pool.query(
      'SELECT ip_address FROM servers WHERE id = $1',
      [userSubscriptionDto.serverId],
    );

    const os = await pool.query('SELECT code from images WHERE id = $1', [
      userSubscriptionDto.osId,
    ]);

    if (planExists.rowCount == 0) {
      throw new NotFoundException(`plan does not exists`);
    }

    if (server.rowCount == 0) {
      throw new NotFoundException(`invailed server`);
    }

    if (os.rowCount == 0) {
      throw new NotFoundException(`no os found with this name`);
    }

    // check if ip available in server
    const IP = await pool.query(
      `SELECT id FROM ip_pool WHERE server = $1 AND allocated = 'f' ORDER BY address LIMIT 1`,
      [userSubscriptionDto.serverId],
    );

    if (IP.rowCount == 0) {
      throw new ConflictException(
        'IP not available in this server try different server',
      );
    }

    const subscriptionId = uuidv4();
    const expiresAt = planExists.rows[0].validity_days;

    // subscribe user to a plan
    await pool.query(
      `INSERT INTO subscriptions (id, user_id, plan_id, in_use, purchased_at, expires_at) VALUES ($1, $2, $3, $4, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP + INTERVAL '${expiresAt} days')`,
      [subscriptionId, userId, planId, true],
    );

    const plan = await (
      await pool.query('SELECT specs FROM plans WHERE id = $1', [planId])
    ).rows[0].specs;

    const instanceId = uuidv4();

    // req to controller api to create an instance
    const createInstanceReq = await (
      await fetch(`${process.env.CONTROLLER_API_URL}/api/instance`, {
        method: 'POST',
        body: JSON.stringify({
          uuid: instanceId,
          name: instanceId,
          vCPU: parseInt(plan.vCPU),
          memory: parseInt(plan.memory),
          storage: parseInt(plan.storage),
          server: String(server.rows[0].ip_address),
          os: String(os),
          auth: userSubscriptionDto.auth,
        }),
      })
    ).json();

    if (createInstanceReq.status != 201) {
      // rollback
      throw new InternalServerErrorException(
        'we can not process you request at this momment, please try after some time',
      );
    }

    // reserver IP
    await pool.query(
      `UPDATE ip_pool SET allocated = 't' WHERE id = $1`,
      [IP.rows[0].id]
    )

    await pool.query(
      'INSERT INTO instances (id, name, image_id, server_id, status, ip_address_id, subscription_id, user_id) VALUES ($1, $2, $3, $4, $5, $6, $7, $8 )',
      [
        instanceId,
        userSubscriptionDto.instanceName,
        userSubscriptionDto.osId,
        userSubscriptionDto.serverId,
        'provisioning',
        IP.rows[0].id, // IP Address ID
        subscriptionId,
        userId,
      ],
    );

    return {
      ...createInstanceReq.response,
      server: userSubscriptionDto.serverId,
    };
  }
}
