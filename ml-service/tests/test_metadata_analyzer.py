from services.metadata_analyzer import analyze_metadata, parse_pdf_date


FULL_METADATA = {
    "/Title": "Test Certificate",
    "/Author": "Test User",
    "/Creator": "Microsoft Word",
    "/Producer": "Microsoft Word",
    "/CreationDate": "D:20250809100000",
    "/ModDate": "D:20250809110000",
}


def test_complete_metadata_has_no_risk():
    result = analyze_metadata(FULL_METADATA, page_count=1)

    assert result["score"] == 0
    assert result["findings"] == []
    assert result["metadata"]["author"] == "Test User"


def test_missing_creator_and_producer_are_reported():
    result = analyze_metadata({"/Author": "Test User"}, page_count=1)

    assert result["score"] > 0
    assert any("creator" in finding for finding in result["findings"])
    assert any("producer" in finding for finding in result["findings"])


def test_modification_before_creation_is_suspicious():
    metadata = dict(FULL_METADATA)
    metadata["/ModDate"] = "D:20240101000000"

    result = analyze_metadata(metadata, page_count=1)

    assert result["score"] == 25
    assert any("earlier than creation" in finding for finding in result["findings"])


def test_missing_metadata_and_pages_score_the_maximum():
    result = analyze_metadata(None, page_count=0)

    assert result["score"] == 40
    assert len(result["findings"]) == 4


def test_parse_pdf_date_handles_common_formats():
    assert parse_pdf_date("D:20250809100000") is not None
    assert parse_pdf_date("20250809100000Z") is not None
    assert parse_pdf_date("") is None
    assert parse_pdf_date("not a date") is None
