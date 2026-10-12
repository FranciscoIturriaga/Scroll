/** For creating the Prisma client used in the app and making sure we only use one instance of it. */

import { PrismaClient } from '@/generated/prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';

const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient };

/** This creates a client pointing to our db's pooled endpoint. */
function createClient(): PrismaClient {
    const adapter = new PrismaPg({
        connectionString: process.env.DATABASE_URL_POOLED!,
    });

    return new PrismaClient({
        adapter,
        log: process.env.NODE_ENV === 'development' ? ['error', 'warn'] : ['error'],
    });
}

/** Making sure there's only one client. */
export const prisma = globalForPrisma.prisma ?? createClient();

/** Making sure a hot reload doesn't create a new client. */
if (process.env.NODE_ENV !== 'production') globalForPrisma.prisma = prisma;