import {
	BadRequestException,
	ConflictException,
	Injectable,
	NotFoundException,
} from "@nestjs/common";
import { InjectRepository } from "@nestjs/typeorm";
import { Repository } from "typeorm";
import { HashingService } from "../common/hashing/hashing.service";
import { CreateUserDto } from "./dto/create-user.dto";
import { UpdatePasswordUserDto } from "./dto/update-password-user.dto";
import { UpdateUserDto } from "./dto/update-user.dto";
import { User } from "./entities/user.entity";

@Injectable()
export class UserService {
	constructor(
		@InjectRepository(User)
		private readonly userRepository: Repository<User>,
		private readonly hashingService: HashingService,
	) {}

	async failIfEmailExist(email: string) {
		const emailExist = await this.userRepository.existsBy({
			email,
		});

		if (emailExist) {
			throw new ConflictException("Email já existe");
		}
	}

	async findOneByOrFail(userData: Partial<User>) {
		const user = await this.userRepository.findOneBy(userData);

		if (!user) {
			throw new NotFoundException("Usuário não encontrado");
		}

		return user;
	}

	async create(dto: CreateUserDto) {
		await this.failIfEmailExist(dto.email);

		const hashedPassword = await this.hashingService.hash(dto.password);

		const newUser: CreateUserDto = {
			name: dto.name,
			email: dto.email,
			password: hashedPassword,
		};
		const createdUser = this.userRepository.create(newUser);
		const res = await this.userRepository.save(createdUser);

		return res;
	}

	async findByEmail(email: string) {
		return await this.userRepository.findOneBy({
			email,
		});
	}

	async findById(id: string) {
		return this.userRepository.findOneBy({ id });
	}

	async save(user: User) {
		return this.userRepository.save(user);
	}

	async update(id: string, dto: UpdateUserDto) {
		if (!dto.name && !dto.email) {
			throw new BadRequestException("Dados não enviados.");
		}

		const user = await this.findOneByOrFail({ id });

		user.name = dto.name ?? user.name;

		if (dto.email && dto.email !== user.email) {
			await this.failIfEmailExist(dto.email);
			user.email = dto.email;
			user.forceLogout = true;
		}

		const res = await this.userRepository.save(user);

		return res;
	}

	async updatePassword(id: string, dto: UpdatePasswordUserDto) {
		const user = await this.findOneByOrFail({ id });

		const isCurrentPasswordValid = await this.hashingService.compare(
			dto.currentPassword,
			user.password,
		);

		if (!isCurrentPasswordValid) {
			throw new BadRequestException("Senha atual inválida.");
		}

		user.password = await this.hashingService.hash(dto.newPassword);
		user.forceLogout = true;

		const res = await this.userRepository.save(user);

		return res;
	}

	async deleteUser(id: string) {
		const user = await this.findOneByOrFail({ id });
		await this.userRepository.delete({ id });

		return user;
	}
}
