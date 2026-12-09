from services.risk_engine import (
    calculate_document_risk,
    calculate_risk_score,
    classify_risk,
    generate_findings,
)


def test_risk_score_uses_the_documented_weights():
    assert calculate_risk_score(100, 0, 0, 0) == 20.0
    assert calculate_risk_score(0, 100, 0, 0) == 25.0
    assert calculate_risk_score(0, 0, 100, 0) == 15.0
    assert calculate_risk_score(0, 0, 0, 100) == 40.0
    assert calculate_risk_score(100, 100, 100, 100) == 100.0


def test_risk_score_clamps_out_of_range_values():
    assert calculate_risk_score(-50, 500, 0, 0) == 25.0


def test_risk_levels_follow_the_thresholds():
    assert classify_risk(0) == "LOW"
    assert classify_risk(29.9) == "LOW"
    assert classify_risk(30) == "MEDIUM"
    assert classify_risk(59.9) == "MEDIUM"
    assert classify_risk(60) == "HIGH"
    assert classify_risk(100) == "HIGH"


def test_document_risk_combines_all_signals():
    result = calculate_document_risk(
        metadata_analysis={"score": 40, "findings": ["Missing producer"]},
        text_analysis={"score": 50, "missing_fields": ["date"], "text_length": 500},
        image_analysis={
            "pages": [
                {
                    "page": 1,
                    "analysis": {
                        "blur_score": 10,
                        "contrast": 5,
                        "brightness": 30,
                        "noise_level": 40,
                    },
                }
            ]
        },
        tampering_analysis={
            "pages": [{"page": 1, "analysis": {"anomaly_score": 80}}]
        },
        ocr_analysis=None,
    )

    assert 0 <= result["risk_score"] <= 100
    assert result["risk_level"] in {"LOW", "MEDIUM", "HIGH"}
    assert 0 <= result["analysis_confidence"] <= 100
    assert set(result["component_scores"]) == {
        "metadata",
        "text",
        "image",
        "tampering",
    }
    assert result["findings"]


def test_tampering_findings_use_severity_levels():
    findings = generate_findings(
        metadata_analysis={},
        text_analysis={},
        image_analysis={},
        tampering_analysis={
            "pages": [
                {"page": 1, "analysis": {"anomaly_score": 70}},
                {"page": 2, "analysis": {"anomaly_score": 40}},
            ]
        },
    )

    severities = [finding["severity"] for finding in findings]

    assert "high" in severities
    assert "medium" in severities


def test_missing_analysis_does_not_crash():
    result = calculate_document_risk(None, None, None, None)

    assert result["risk_level"] == "LOW"
    assert result["component_scores"]["tampering"] == 0
