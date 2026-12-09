from services.ml_analysis import (
    build_ml_features,
    run_ml_analysis,
)


ANALYSIS = {
    "metadata_analysis": {
        "score": 60,
        "findings": [],
    },
    "text_analysis": {
        "score": 50,
        "document_type": "certificate",
        "missing_fields": ["certificate_number", "date"],
        "repeated_text": [],
        "text_length": 600,
        "findings": [],
    },
    "image_analysis": {
        "pages": [
            {
                "page": 1,
                "analysis": {
                    "blur_score": 50,
                    "contrast": 35,
                    "brightness": 240,
                },
            }
        ]
    },
    "tampering_analysis": {
        "pages": [
            {
                "page": 1,
                "analysis": {"anomaly_score": 75},
            }
        ]
    },
}


def test_features_are_built_from_every_analyzer():
    features = build_ml_features(**ANALYSIS)

    assert features["metadata_score"] == 60
    assert features["text_score"] == 50
    assert features["missing_field_count"] == 2
    assert features["repeated_text_count"] == 0
    assert features["text_length"] == 600
    assert features["average_blur"] == 50
    assert features["average_contrast"] == 35
    assert features["average_brightness"] == 240
    assert features["tampering_score"] == 75


def test_empty_analysis_produces_zero_features():
    features = build_ml_features({}, {}, {}, {})

    assert all(value == 0 for value in features.values())


def test_run_ml_analysis_returns_features_and_prediction():
    result = run_ml_analysis(**ANALYSIS)

    assert result["features"]["tampering_score"] == 75
    assert result["prediction"]["prediction"] in {"GENUINE", "SUSPICIOUS"}
