import { InternalServerErrorException, Module } from "@nestjs/common";
import { JwtModule } from "@nestjs/jwt";
import { CommonModule } from "../common/common.module";
import { UserModule } from "../user/user.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { JwtStrategy } from "./jwt.strategy";

@Module({
	imports: [
		UserModule,
		CommonModule,
		JwtModule.registerAsync({
			useFactory: () => {
				const secret = process.env.JWT_SECRET;
				const jwtExpiration: any = process.env.JWT_EXPIRATION;

				if (!jwtExpiration) {
					throw new InternalServerErrorException(
						"JWT_EXPIRATION not found in enviroment",
					);
				}

				if (!secret) {
					throw new InternalServerErrorException(
						"JWT_SECRET not found in enviroment",
					);
				}

				return {
					secret,
					signOptions: { expiresIn: jwtExpiration },
				};
			},
		}),
	],
	controllers: [AuthController],
	providers: [AuthService, JwtStrategy],
})
export class AuthModule {}
