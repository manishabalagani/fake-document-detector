const request = require("supertest");
const { sequelize } = require("../config/db");
const app = require("../server");
const { User } = require("../models");

beforeAll(async () => {
    await sequelize.sync({ force: true });
});

afterAll(async () => {
    await sequelize.close();
});

describe("Auth API", () => {
    it("registers a new user", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Test User",
                email: "test@example.com",
                password: "secret123"
            });

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.user.email).toBe("test@example.com");
    });

    it("rejects duplicate email", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({
                name: "Again",
                email: "test@example.com",
                password: "secret123"
            });

        expect(response.status).toBe(409);
        expect(response.body.success).toBe(false);
    });

    it("rejects missing fields", async () => {
        const response = await request(app)
            .post("/api/auth/register")
            .send({ email: "x@example.com" });

        expect(response.status).toBe(400);
        expect(response.body.success).toBe(false);
    });

    it("logs in with valid credentials", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "secret123"
            });

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(typeof response.body.token).toBe("string");
    });

    it("rejects a wrong password", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "test@example.com",
                password: "wrong"
            });

        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
    });

    it("rejects an unknown email", async () => {
        const response = await request(app)
            .post("/api/auth/login")
            .send({
                email: "nobody@example.com",
                password: "secret123"
            });

        expect(response.status).toBe(401);
    });
});
