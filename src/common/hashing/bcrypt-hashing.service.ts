import * as bcryptjs from "bcryptjs";
import { HashingService } from "./hashing.service";

export class BcryptHashingService extends HashingService {
	async hash(password: string): Promise<string> {
		const salt = await bcryptjs.genSalt(8);
		const hash = await bcryptjs.hash(password, salt);

		return hash;
	}
	async compare(password: string, hash: string): Promise<boolean> {
		const resultCompare = await bcryptjs.compare(password, hash);
		return resultCompare;
	}
}
