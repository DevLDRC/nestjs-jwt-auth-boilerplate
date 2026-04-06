import { Body, Controller, Post } from "@nestjs/common";
import { AuthService } from "./auth.service";
import { LoginDto } from "./dto/login.dto";

@Controller("auth")
export class AuthController {
	constructor(private readonly appService: AuthService) {}

	@Post("login")
	login(@Body() loginDto: LoginDto) {
		return this.appService.login(loginDto);
	}
}
