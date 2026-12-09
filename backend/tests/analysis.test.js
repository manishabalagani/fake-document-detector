jest.mock("../services/analysisService", () => ({
    analyzeDocument: jest.fn()
}));

const request = require("supertest");
const { sequelize } = require("../config/db");
const app = require("../server");
const { analyzeDocument } = require("../services/analysisService");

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
            name: "Analysis User",
            email: "analysis@example.com",
            password: "secret123"
        });

    const login = await request(app)
        .post("/api/auth/login")
        .send({
            email: "analysis@example.com",
            password: "secret123"
        });

    return login.body.token;
}

async function uploadDocument(token) {
    const response = await request(app)
        .post("/api/documents/upload")
        .set("Authorization", `Bearer ${token}`)
        .attach("document", Buffer.from("hello"), "test.pdf");

    return response.body.document.id;
}

describe("Analysis API", () => {
    beforeEach(() => {
        analyzeDocument.mockReset();
    });

    it("rejects analysis without a token", async () => {
        const response = await request(app)
            .post("/api/analysis/1");

        expect(response.status).toBe(401);
    });

    it("returns 404 for a missing document", async () => {
        const token = await registerAndLogin();

        const response = await request(app)
            .post("/api/analysis/999")
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
    });

    it("analyzes a document and stores the result", async () => {
        const token = await registerAndLogin();
        const documentId = await uploadDocument(token);

        analyzeDocument.mockResolvedValue({
            result: "suspicious",
            confidence: 87,
            reason: "Machine-learning verdict: SUSPICIOUS."
        });

        const response = await request(app)
            .post(`/api/analysis/${documentId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(201);
        expect(response.body.success).toBe(true);
        expect(response.body.analysis.result).toBe("suspicious");
        expect(response.body.analysis.confidence).toBe(87);
        expect(analyzeDocument).toHaveBeenCalledTimes(1);
    });

    it("returns 502 and marks the document failed when analysis fails", async () => {
        const token = await registerAndLogin();
        const documentId = await uploadDocument(token);

        analyzeDocument.mockRejectedValue(new Error("service down"));

        const response = await request(app)
            .post(`/api/analysis/${documentId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(502);
        expect(response.body.success).toBe(false);
        expect(response.body.message).toBe("service down");
    });

    it("reads a stored analysis", async () => {
        const token = await registerAndLogin();
        const documentId = await uploadDocument(token);

        analyzeDocument.mockResolvedValue({
            result: "genuine",
            confidence: 92,
            reason: "Machine-learning verdict: GENUINE."
        });

        await request(app)
            .post(`/api/analysis/${documentId}`)
            .set("Authorization", `Bearer ${token}`);

        const response = await request(app)
            .get(`/api/analysis/${documentId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(200);
        expect(response.body.success).toBe(true);
        expect(response.body.analysis.result).toBe("genuine");
        expect(response.body.document.originalName).toBe("test.pdf");
    });

    it("returns 404 when no analysis exists yet", async () => {
        const token = await registerAndLogin();
        const documentId = await uploadDocument(token);

        const response = await request(app)
            .get(`/api/analysis/${documentId}`)
            .set("Authorization", `Bearer ${token}`);

        expect(response.status).toBe(404);
    });

    it("prevents reading another user's analysis", async () => {
        const tokenA = await registerAndLogin();

        await request(app)
            .post("/api/auth/register")
            .send({
                name: "Other",
                email: "other2@example.com",
                password: "secret123"
            });

        const loginB = await request(app)
            .post("/api/auth/login")
            .send({
                email: "other2@example.com",
                password: "secret123"
            });

        const documentId = await uploadDocument(tokenA);

        const response = await request(app)
            .get(`/api/analysis/${documentId}`)
            .set("Authorization", `Bearer ${loginB.body.token}`);

        expect(response.status).toBe(404);
    });
});
