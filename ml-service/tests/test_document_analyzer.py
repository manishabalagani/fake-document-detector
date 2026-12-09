import pytest
from PIL import Image

import services.document_analyzer as document_analyzer


OCR_TEXT = """
CERTIFICATE OF COMPLETION

Name: Test User
Course: Python Engineering
Issue Date: 09 August 2026
Certificate Number: TEST-001
"""


@pytest.fixture
def patched_pipeline(monkeypatch):
    """Replace the parts that need Poppler and Tesseract."""

    monkeypatch.setattr(
        document_analyzer,
        "perform_pdf_ocr",
        lambda path: {"text": OCR_TEXT, "confidence": 91.5},
    )
    monkeypatch.setattr(
        document_analyzer,
        "render_pdf_pages",
        lambda path: [Image.new("RGB", (200, 300), "white")],
    )
    monkeypatch.setattr(
        document_analyzer,
        "analyze_pdf_images",
        lambda path: {
            "pages": [
                {
                    "page": 1,
                    "analysis": {
                        "blur_score": 120,
                        "contrast": 40,
                        "brightness": 220,
                        "noise_level": 5,
                    },
                }
            ],
            "page_count": 1,
        },
    )


def test_full_pipeline_returns_every_section(monkeypatch, patched_pipeline, sample_pdf):
    result = document_analyzer.analyze_pdf(str(sample_pdf))

    for key in (
        "file_name",
        "page_count",
        "metadata_analysis",
        "text_analysis",
        "image_analysis",
        "tampering_analysis",
        "ml_analysis",
        "risk_analysis",
    ):
        assert key in result

    assert result["file_type"] == "PDF"
    assert result["page_count"] == 1
    assert result["text_analysis"]["document_type"] == "certificate"
    assert result["ml_analysis"]["prediction"]["prediction"] in {
        "GENUINE",
        "SUSPICIOUS",
    }


def test_pipeline_survives_a_broken_analyzer(monkeypatch, patched_pipeline, sample_pdf):
    def explode(*args, **kwargs):
        raise RuntimeError("renderer unavailable")

    monkeypatch.setattr(document_analyzer, "render_pdf_pages", explode)

    result = document_analyzer.analyze_pdf(str(sample_pdf))

    assert result["tampering_analysis"]["pages"] == []
    assert result["risk_analysis"]["risk_level"] in {"LOW", "MEDIUM", "HIGH"}


def test_missing_file_raises(tmp_path):
    with pytest.raises(FileNotFoundError):
        document_analyzer.analyze_pdf(str(tmp_path / "missing.pdf"))


def test_non_pdf_file_raises(tmp_path):
    path = tmp_path / "notes.txt"
    path.write_text("hello")

    with pytest.raises(ValueError):
        document_analyzer.analyze_pdf(str(path))
