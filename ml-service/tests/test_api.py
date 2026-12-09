import main
from fastapi.testclient import TestClient

client = TestClient(main.app)


def test_health_endpoint_reports_the_model():
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json()["status"] == "ok"
    assert response.json()["model_available"] is True


def test_model_info_endpoint_lists_features():
    response = client.get("/model-info")

    assert response.status_code == 200
    assert response.json()["feature_order"]


def test_rejects_non_pdf_extension(png_bytes):
    response = client.post(
        "/analyze",
        files={"document": ("photo.png", png_bytes, "image/png")},
    )

    assert response.status_code == 415


def test_rejects_empty_file():
    response = client.post(
        "/analyze",
        files={"document": ("empty.pdf", b"", "application/pdf")},
    )

    assert response.status_code == 400


def test_rejects_a_file_without_pdf_signature(png_bytes):
    response = client.post(
        "/analyze",
        files={"document": ("fake.pdf", png_bytes, "application/pdf")},
    )

    assert response.status_code == 400
    assert "not a valid PDF" in response.json()["detail"]


def test_analyze_returns_the_pipeline_result(monkeypatch, pdf_bytes):
    monkeypatch.setattr(
        main,
        "analyze_pdf",
        lambda path: {"file_name": "sample.pdf", "page_count": 1},
    )

    response = client.post(
        "/analyze",
        files={"document": ("sample.pdf", pdf_bytes, "application/pdf")},
    )

    assert response.status_code == 200
    assert response.json()["page_count"] == 1


def test_analyze_reports_pipeline_errors(monkeypatch, pdf_bytes):
    def explode(path):
        raise RuntimeError("poppler is missing")

    monkeypatch.setattr(main, "analyze_pdf", explode)

    response = client.post(
        "/analyze",
        files={"document": ("sample.pdf", pdf_bytes, "application/pdf")},
    )

    assert response.status_code == 500
    assert "poppler is missing" in response.json()["detail"]
