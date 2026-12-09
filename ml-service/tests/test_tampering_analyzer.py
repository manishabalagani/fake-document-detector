from PIL import Image

from services.tampering_analyzer import analyze_tampering


def test_anomaly_score_is_bounded(sharp_image):
    result = analyze_tampering(sharp_image)

    assert 0 <= result["anomaly_score"] <= 100
    assert "noise_analysis" in result
    assert "edge_analysis" in result


def test_uniform_image_has_no_anomaly():
    result = analyze_tampering(Image.new("RGB", (200, 200), (128, 128, 128)))

    assert result["anomaly_score"] == 0
    assert result["noise_analysis"]["variation"] == 0


def test_edge_heavy_image_scores_higher_than_uniform(sharp_image):
    uniform = Image.new("RGB", (400, 300), (128, 128, 128))

    assert (
        analyze_tampering(sharp_image)["anomaly_score"]
        > analyze_tampering(uniform)["anomaly_score"]
    )
