import services.ocr_analyzer as ocr_analyzer
from services.ocr_analyzer import perform_ocr, perform_pdf_ocr


def test_ocr_returns_text_and_average_confidence(monkeypatch, sharp_image):
    monkeypatch.setattr(
        ocr_analyzer.pytesseract,
        "image_to_string",
        lambda *args, **kwargs: "  HELLO WORLD  ",
    )
    monkeypatch.setattr(
        ocr_analyzer.pytesseract,
        "image_to_data",
        lambda *args, **kwargs: {"conf": ["90", "70", "-1"]},
    )

    result = perform_ocr(sharp_image)

    assert result["text"] == "HELLO WORLD"
    assert result["confidence"] == 80.0
    assert "error" not in result


def test_ocr_handles_a_missing_image():
    assert perform_ocr(None) == {"text": "", "confidence": 0}


def test_ocr_errors_are_returned_not_raised(monkeypatch, sharp_image):
    def explode(*args, **kwargs):
        raise RuntimeError("tesseract crashed")

    monkeypatch.setattr(ocr_analyzer.pytesseract, "image_to_string", explode)

    result = perform_ocr(sharp_image)

    assert result["text"] == ""
    assert "tesseract crashed" in result["error"]


def test_pdf_ocr_reports_a_missing_tesseract(monkeypatch, sample_pdf):
    monkeypatch.setattr(ocr_analyzer, "tesseract_available", lambda: False)

    result = perform_pdf_ocr(str(sample_pdf))

    assert result["pages_processed"] == 0
    assert "Tesseract is not installed" in result["error"]


def test_pdf_ocr_reports_a_missing_file():
    result = perform_pdf_ocr("does-not-exist.pdf")

    assert result["pages_processed"] == 0
    assert "not found" in result["error"]
