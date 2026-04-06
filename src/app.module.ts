import { Module } from "@nestjs/common";
import { ConfigModule } from "@nestjs/config";
import { APP_FILTER, APP_GUARD } from "@nestjs/core";
import { ThrottlerGuard, ThrottlerModule } from "@nestjs/throttler";
import { TypeOrmModule } from "@nestjs/typeorm";
import { AuthModule } from "./auth/auth.module";
import { CommonModule } from "./common/common.module";
import { AllExceptionsFilter } from "./common/filters/all-exeptions.filter";

@Module({
	imports: [
		AuthModule,
		ConfigModule.forRoot({
			isGlobal: true,
		}),
		TypeOrmModule.forRootAsync({
			useFactory: () => {
				if (process.env.DB_TYPE === "better-sqlite3") {
					return {
						type: "better-sqlite3",
						database: process.env.DB_DATABASE || "./db.sqlite",
						synchronize: process.env.DB_SYNCHRONIZE === "1",
						autoLoadEntities: process.env.DB_AUTO_LOAD_ENTITIES === "1",
						// entities: [User, Post],
					};
				}
				return {
					type: "postgres",
					host: process.env.DB_HOST,
					port: parseInt(process.env.DB_PORT || "5432", 10),
					username: process.env.DB_USERNAME,
					password: process.env.DB_PASSWORD,
					database: process.env.DB_DATABASE,
					synchronize: process.env.DB_SYNCHRONIZE === "1",
					autoLoadEntities: process.env.DB_AUTO_LOAD_ENTITIES === "1",
				};
			},
		}),
		CommonModule,
		ThrottlerModule.forRoot({
			throttlers: [
				{
					ttl: 10000,
					limit: 10,
					blockDuration: 5000,
				},
			],
		}),
	],
	controllers: [],
	providers: [
		{
			provide: APP_FILTER,
			useClass: AllExceptionsFilter,
		},
		{
			provide: APP_GUARD,
			useClass: ThrottlerGuard,
		},
	],
})
export class AppModule {}
