import { IsNotEmpty, IsString } from "class-validator";

export class UpdatePasswordUserDto {
	@IsString({ message: "Senha precisa ser uma string" })
	@IsNotEmpty({ message: "Senha não pode estar vazio" })
	currentPassword: string;

	@IsString({ message: "Senha precisa ser uma string" })
	@IsNotEmpty({ message: "Senha não pode estar vazio" })
	newPassword: string;
}
