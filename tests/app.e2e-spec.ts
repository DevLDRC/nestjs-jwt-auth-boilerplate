import { existsSync, rmSync } from "node:fs";
import { join } from "node:path";
import {
	afterEach,
	beforeAll,
	beforeEach,
	describe,
	expect,
	it,
} from "@jest/globals";
import { INestApplication, ValidationPipe } from "@nestjs/common";
import { Test, TestingModule } from "@nestjs/testing";
import request from "supertest";
import { App } from "supertest/types";
import { AppModule } from "../src/app.module";

describe("App (e2e)", () => {
	let app: INestApplication<App>;
	const testDbPath = join(process.cwd(), "tests", "test.e2e.sqlite");

	const makeUserPayload = () => ({
		name: "John Doe",
		email: `johndoe${Date.now()}-${Math.random().toString(16).slice(2)}@mail.com`,
		password: "123456",
	});

	const cleanupDatabase = () => {
		if (existsSync(testDbPath)) {
			rmSync(testDbPath, { force: true });
		}
	};

	beforeAll(() => {
		process.env.DB_TYPE = "better-sqlite3";
		process.env.DB_DATABASE = testDbPath;
		process.env.DB_SYNCHRONIZE = "1";
		process.env.DB_AUTO_LOAD_ENTITIES = "1";
		process.env.JWT_SECRET = "test-secret";
		process.env.JWT_EXPIRATION = "1h";
		process.env.CORS_WHITELIST = "http://localhost:3000";
	});

	beforeEach(async () => {
		cleanupDatabase();

		const moduleFixture: TestingModule = await Test.createTestingModule({
			imports: [AppModule],
		}).compile();

		app = moduleFixture.createNestApplication();
		app.useGlobalPipes(
			new ValidationPipe({
				whitelist: true,
				forbidNonWhitelisted: true,
			}),
		);
		await app.init();
	});

	afterEach(async () => {
		await app.close();
		cleanupDatabase();
	});

	it("creates a user and hides the password in the response", async () => {
		const payload = makeUserPayload();

		const response = await request(app.getHttpServer())
			.post("/user")
			.send(payload)
			.expect(201);

		expect(response.body).toEqual(
			expect.objectContaining({
				id: expect.any(String),
				name: payload.name,
				email: payload.email,
				createdAt: expect.any(String),
				updatedAt: expect.any(String),
			}),
		);
		expect(response.body.password).toBeUndefined();
	});

	it("logs in and returns an access token", async () => {
		const payload = makeUserPayload();

		await request(app.getHttpServer())
			.post("/user")
			.send(payload)
			.expect(201);

		const response = await request(app.getHttpServer())
			.post("/auth/login")
			.send({
				email: payload.email,
				password: payload.password,
			})
			.expect(201);

		expect(response.body).toEqual({
			accessToken: expect.any(String),
		});
	});

	it("rejects access to /user/me without a token", async () => {
		const response = await request(app.getHttpServer())
			.get("/user/me")
			.expect(401);

		expect(response.body).toEqual(
			expect.objectContaining({
				statusCode: 401,
				message: expect.any(Array),
			}),
		);
	});

	it("invalidates the current token after changing the password", async () => {
		const payload = makeUserPayload();

		await request(app.getHttpServer())
			.post("/user")
			.send(payload)
			.expect(201);

		const loginResponse = await request(app.getHttpServer())
			.post("/auth/login")
			.send({
				email: payload.email,
				password: payload.password,
			})
			.expect(201);

		const accessToken = loginResponse.body.accessToken;

		await request(app.getHttpServer())
			.patch("/user/me/password")
			.set("Authorization", `Bearer ${accessToken}`)
			.send({
				currentPassword: payload.password,
				newPassword: "654321",
			})
			.expect(200);

		await request(app.getHttpServer())
			.get("/user/me")
			.set("Authorization", `Bearer ${accessToken}`)
			.expect(401);

		const reloginResponse = await request(app.getHttpServer())
			.post("/auth/login")
			.send({
				email: payload.email,
				password: "654321",
			})
			.expect(201);

		expect(reloginResponse.body).toEqual({
			accessToken: expect.any(String),
		});
	});

	it("does not allow one authenticated user to modify another user's data", async () => {
		const firstUser = makeUserPayload();
		const secondUser = makeUserPayload();

		const firstUserCreation = await request(app.getHttpServer())
			.post("/user")
			.send(firstUser)
			.expect(201);

		const secondUserCreation = await request(app.getHttpServer())
			.post("/user")
			.send(secondUser)
			.expect(201);

		const firstUserLogin = await request(app.getHttpServer())
			.post("/auth/login")
			.send({
				email: firstUser.email,
				password: firstUser.password,
			})
			.expect(201);

		const firstUserToken = firstUserLogin.body.accessToken;
		const changedName = "John Doe Updated";

		const updateResponse = await request(app.getHttpServer())
			.patch("/user/me")
			.set("Authorization", `Bearer ${firstUserToken}`)
			.send({
				name: changedName,
			})
			.expect(200);

		expect(updateResponse.body).toEqual(
			expect.objectContaining({
				id: firstUserCreation.body.id,
				name: changedName,
				email: firstUser.email,
			}),
		);

		const secondUserLogin = await request(app.getHttpServer())
			.post("/auth/login")
			.send({
				email: secondUser.email,
				password: secondUser.password,
			})
			.expect(201);

		const secondUserProfile = await request(app.getHttpServer())
			.get("/user/me")
			.set("Authorization", `Bearer ${secondUserLogin.body.accessToken}`)
			.expect(200);

		expect(secondUserProfile.body).toEqual(
			expect.objectContaining({
				id: secondUserCreation.body.id,
				name: secondUser.name,
				email: secondUser.email,
			}),
		);
		expect(secondUserProfile.body.name).not.toBe(changedName);
	});
});
