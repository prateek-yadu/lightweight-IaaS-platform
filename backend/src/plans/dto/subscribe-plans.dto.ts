import z from 'zod';

export const userSubscriptionSchema = z.object({
  serverId: z.uuidv4(),
  instanceName: z.string().max(50),
  osId: z.uuidv4(),
  auth: z.object({
    password: z.string().max(50).optional(),
    ssh_key: z.array(z.string()).optional(),
  }),
});

export type UserSubscriptionDto = z.infer<typeof userSubscriptionSchema>;
