const request = require("supertest");
const { sequelize } = require("../config/db");
const app = require("../server");

beforeAll(async () => {
    await sequelize.sync({ force: true });
});

afterAll(async () => {
    await sequelize.close();
});

async function registerAndLogin() {
    await request(app)
        .post("/api/auth/register")
        .send({
            name: "Doc User",
            email: "doc@example.com",
            password: "secret123"
        });

    const login = await request(app)
        .post("/api/auth/login")
        .send({
            email: "doc@example.com",
            password: "secret123"
        });

    return login.body.token;
}

describe("Documents API", () => {
    it("rejects upload without a token", async () => {
        const response = await request(app)
            .post("/api/documents/upload")
            .attach("document", Buffer.from("hello"), "test.pdf");

        expect(response.status).toBe(401);
    });

    it("uploads a PDF", async () => {
        const token = await registerAndLogin();

        const response = await request(app)
            .post("/api/documents/upload")
            .set("Authorization", `Bearer ${token}`)
            .attach("document", Buffer.from("hello"), "test.pdf");

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.document.originalName).toBe("test.pdf");
    });

    it("rejects a non-PDF file", async () => {
        const token = await registerAndLogin();

        const response = await request(app)
            .post("/api/documents/upload")
            .set("Authorization", `Bearer ${token}`)
            .attach("document", Buffer.from("hello"), "test.txt");

        expect(response.status).toBe(415);
        expect(response.body.success).toBe(false);
    });

    it("lists the user's documents", async () => {
        await request(app)
            .post("/api/auth/register")
            .send({
                name: "List User",
                email: "list@example.com",
                password: "secret123"
            });

        const login = await request(app)
            .post("/api/auth/login")
            .send({
                email: "list@example.com",
                password: "secret123"
            });

        const token = login.body.token;

        await request(app)
            .post("/api/documents/upload")
            .set("Authorization", `Bearer ${token}`)
            .attach("document", Buffer.from("hello"), "test.pdf");

        const response = await request(app)
            .get("/api/documents/my-documents")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(Array.isArray(response.body.documents)).toBe(true);
        expect(response.body.documents.length).toBe(1);
    });

    it("does not expose other users' documents", async () => {
        const tokenA = await registerAndLogin();

        await request(app)
            .post("/api/documents/upload")
            .set("Authorization", `Bearer ${tokenA}`)
            .attach("document", Buffer.from("hello"), "a.pdf");

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Other",
                email: "other@example.com",
                password: "secret123"
            });

        const loginB = await request(app)
            .post("/api/auth/login")
            .send({
                email: "other@example.com",
                password: "secret123"
            });

        const response = await request(app)
            .get("/api/documents/my-documents")
            .set("Authorization", `Bearer ${loginB.body.token}`);

        expect(response.status).toBe(200);
        expect(response.body.documents.length).toBe(0);
    });
});
