import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '@prisma/client';
import * as pg from "pg";

@Injectable()
export class DatabaseService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
    private readonly logger = new Logger(DatabaseService.name);
    private pool: pg.Pool;

    constructor(private configService: ConfigService) {

        const connectionString = configService.get<string>('DATABASE_URL');
        if (!connectionString) throw new Error("DATABASE_URL required");

        const newPool = new pg.Pool({ connectionString });
        const adapter = new PrismaPg(newPool);

        super({ adapter });

        this.pool = newPool;
    }
    async onModuleInit() {
        try {
            await this.$connect();
            this.logger.log('Successfully connected to the database.');
        } catch (error) {
            this.logger.error('Failed to connect to the database', error);
        }
    }
    async onModuleDestroy() {
        await this.$disconnect();
        await this.pool.end();
        this.logger.log('Database connection pool closed.');
    }

}
