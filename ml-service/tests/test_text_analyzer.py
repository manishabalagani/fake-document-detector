from services.text_analyzer import (
    analyze_text,
    check_repeated_text,
    detect_document_type,
    parse_date,
)


CERTIFICATE_TEXT = """
CERTIFICATE OF COMPLETION

Name: Test User
Course: Python Programming
Issue Date: 09 August 2026
Certificate Number: TEST-001
"""

ALLOTMENT_TEXT = """
PROVISIONAL ALLOTMENT ORDER

Candidate's Name: GUBBALA ROHAN
Father's Name : GUBBALA SRINIVAS
Gender/Region : BOYS/AU
Hall Ticket No : 1234567890
Rank : 1234

The candidate is pleased to allot a seat to the above candidate in
SMT. B. SEETHA POLYTECHNIC (SSBV), BHIMAVARAM, WG in
COMPUTER SCIENCE AND ENGINEERING (CSE), under BC_B_GEN_AU category.

Printed as on Dt : 09-08-2026
"""


def test_certificate_is_detected_and_fields_are_complete():
    result = analyze_text(CERTIFICATE_TEXT)

    assert result["document_type"] == "certificate"
    assert result["missing_fields"] == []
    assert result["text_length"] > 0
    assert result["score"] < 40


def test_empty_text_is_high_risk():
    result = analyze_text("")

    assert result["score"] == 100
    assert result["document_type"] == "unknown"
    assert result["findings"] == ["No readable text was found"]


def test_missing_fields_raise_the_score():
    result = analyze_text("CERTIFICATE OF COMPLETION\nCertificate Number: A-1")

    assert result["document_type"] == "certificate"
    assert "name" in result["missing_fields"]
    assert result["score"] > 0


def test_allotment_order_fields_are_extracted():
    result = analyze_text(ALLOTMENT_TEXT)

    assert result["document_type"] == "allotment_order"

    fields = result["fields"]

    assert fields["name"] == "GUBBALA ROHAN"
    assert fields["hall_ticket_no"] == "1234567890"
    assert fields["category"] == "BC_B_GEN_AU"
    assert fields["college"].startswith("SMT.")
    assert fields["course"].startswith("COMPUTER")
    assert fields["printed_date"] == "09-08-2026"


def test_repeated_lines_are_counted():
    result = check_repeated_text("line one\nline one\nline two")

    assert result["repeated_lines"] == ["line one"]
    assert result["score"] == 10


def test_document_type_defaults_to_unknown():
    assert detect_document_type("just some text") == "unknown"
    assert detect_document_type("TAX INVOICE") == "invoice"


def test_parse_date_supports_several_formats():
    assert parse_date("09-08-2026") is not None
    assert parse_date("2026-08-09") is not None
    assert parse_date("09 August 2026") is not None
    assert parse_date("31-02-2026") is None
    assert parse_date("") is None
