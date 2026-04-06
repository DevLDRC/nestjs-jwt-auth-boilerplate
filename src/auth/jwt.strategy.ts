import {
	Injectable,
	InternalServerErrorException,
	UnauthorizedException,
} from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { UserService } from "../user/user.service";
import { JwtPayloadProps } from "./interfaces/jwt-payload";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
	constructor(private readonly userService: UserService) {
		const secret = process.env.JWT_SECRET;

		if (!secret) {
			throw new InternalServerErrorException(
				"JWT_SECRET not found in enviroment",
			);
		}

		super({
			jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
			ignoreExpiration: false,
			secretOrKey: secret,
		});
	}

	async validate(payload: JwtPayloadProps) {
		const user = await this.userService.findById(payload.sub);

		if (!user || user.forceLogout) {
			throw new UnauthorizedException("Você precisa fazer login novamente");
		}

		return user;
	}
}
