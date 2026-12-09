import pytest

from services.image_analyzer import analyze_image


def test_sharp_image_has_higher_blur_score(sharp_image, blurry_image):
    sharp = analyze_image(sharp_image)
    blurry = analyze_image(blurry_image)

    assert sharp["blur_score"] > blurry["blur_score"]


def test_image_metrics_are_in_expected_ranges(sharp_image):
    result = analyze_image(sharp_image)

    assert result["width"] == 400
    assert result["height"] == 300
    assert 0 <= result["brightness"] <= 255
    assert 0 <= result["contrast"] <= 255
    assert 0 <= result["edge_density"] <= 1
    assert result["blur_score"] >= 0


def test_invalid_image_raises_value_error():
    with pytest.raises(ValueError):
        analyze_image(None)
