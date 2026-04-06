import {
	Body,
	Controller,
	Delete,
	Get,
	Patch,
	Post,
	Req,
	UseGuards,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/guards/jwt-auth.guard";
import { type AuthenticatedRequest } from "../auth/interfaces/authenticated-request";
import { CreateUserDto } from "./dto/create-user.dto";
import { ResponseUserDto } from "./dto/response-user.dto";
import { UpdatePasswordUserDto } from "./dto/update-password-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { UserService } from "./user.service";
// import { ConfigService } from "@nestjs/config";

@Controller("user")
export class UserController {
	constructor(
		// private readonly configService: ConfigService,
		private readonly userService: UserService,
	) {}

	@UseGuards(JwtAuthGuard)
	@Get("me")
	async findOne(@Req() req: AuthenticatedRequest) {
		// console.log(req.user);
		const user = await this.userService.findOneByOrFail({ id: req.user.id });
		// console.log(process.env.TEST);
		// console.log(this.configService.get("TEST3", "DEFAULT"));

		return new ResponseUserDto(user);
	}

	@Post()
	async create(@Body() dto: CreateUserDto) {
		const user = await this.userService.create(dto);
		return new ResponseUserDto(user);
	}

	@UseGuards(JwtAuthGuard)
	@Patch("/me")
	async update(@Req() req: AuthenticatedRequest, @Body() dto: UpdateUserDto) {
		const user = await this.userService.update(req.user.id, dto);
		return new ResponseUserDto(user);
	}

	@UseGuards(JwtAuthGuard)
	@Patch("/me/password")
	async updatePassword(
		@Req() req: AuthenticatedRequest,
		@Body() dto: UpdatePasswordUserDto,
	) {
		const user = await this.userService.updatePassword(req.user.id, dto);
		return new ResponseUserDto(user);
	}

	@UseGuards(JwtAuthGuard)
	@Delete("me")
	async deleteUser(@Req() req: AuthenticatedRequest) {
		const user = await this.userService.deleteUser(req.user.id);

		return new ResponseUserDto(user);
	}
}
