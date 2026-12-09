import pytest

from services.ml_predictor import (
    FEATURE_ORDER,
    build_feature_dataframe,
    get_model_info,
    predict_document,
    safe_float,
)


LOW_RISK_FEATURES = {
    "metadata_score": 5,
    "text_score": 5,
    "missing_field_count": 0,
    "repeated_text_count": 0,
    "text_length": 1200,
    "average_blur": 180,
    "average_contrast": 52,
    "average_brightness": 220,
    "tampering_score": 5,
}

HIGH_RISK_FEATURES = {
    "metadata_score": 80,
    "text_score": 65,
    "missing_field_count": 5,
    "repeated_text_count": 4,
    "text_length": 450,
    "average_blur": 30,
    "average_contrast": 28,
    "average_brightness": 252,
    "tampering_score": 90,
}


def test_model_info_lists_the_feature_order():
    info = get_model_info()

    assert info["feature_order"] == FEATURE_ORDER
    assert info["classes"]
    assert info["model_type"]


def test_prediction_returns_two_bounded_probabilities():
    result = predict_document(HIGH_RISK_FEATURES)

    assert result["prediction"] in {"GENUINE", "SUSPICIOUS"}
    assert 0 <= result["genuine_probability"] <= 1
    assert 0 <= result["suspicious_probability"] <= 1
    assert pytest.approx(
        result["genuine_probability"] + result["suspicious_probability"],
        abs=1e-3,
    ) == 1.0


def test_high_risk_features_score_more_suspicious_than_low_risk():
    low = predict_document(LOW_RISK_FEATURES)
    high = predict_document(HIGH_RISK_FEATURES)

    assert high["suspicious_probability"] > low["suspicious_probability"]


def test_missing_features_fall_back_to_defaults():
    frame = build_feature_dataframe({})

    assert list(frame.columns) == FEATURE_ORDER
    assert frame.iloc[0].tolist() == [0.0] * len(FEATURE_ORDER)


def test_safe_float_rejects_invalid_values():
    assert safe_float("12.5") == 12.5
    assert safe_float(None) == 0.0
    assert safe_float("abc", default=1.5) == 1.5
    assert safe_float(float("nan"), default=2.0) == 2.0
    assert safe_float(float("inf"), default=3.0) == 3.0
