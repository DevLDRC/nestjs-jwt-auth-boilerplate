import { Injectable, UnauthorizedException } from "@nestjs/common";
import { JwtService } from "@nestjs/jwt";
import { HashingService } from "../common/hashing/hashing.service";
import { UserService } from "../user/user.service";
import { LoginDto } from "./dto/login.dto";
import { JwtPayloadProps } from "./interfaces/jwt-payload";

@Injectable()
export class AuthService {
	constructor(
		private readonly userService: UserService,
		private readonly hashingService: HashingService,
		private readonly jwtService: JwtService,
	) {}

	async login(loginDto: LoginDto) {
		const user = await this.userService.findByEmail(loginDto.email);

		if (!user) {
			throw new UnauthorizedException("Usuario ou senha inválidos.");
		}

		const checkPassoword = await this.hashingService.compare(
			loginDto.password,
			user.password,
		);

		if (!checkPassoword) {
			throw new UnauthorizedException("Usuario ou senha inválidos.");
		}

		const jwtPayload: JwtPayloadProps = {
			sub: user.id,
			email: user.email,
		};

		user.forceLogout = false;
		await this.userService.save(user);

		const accessToken = await this.jwtService.signAsync(jwtPayload);

		return { accessToken };
	}
}
