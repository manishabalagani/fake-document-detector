import io

import pytest
from PIL import Image, ImageDraw


@pytest.fixture
def sharp_image():
    """A high-contrast image with clear edges."""

    image = Image.new("RGB", (400, 300), "white")
    draw = ImageDraw.Draw(image)

    for x in range(0, 400, 20):
        draw.rectangle([x, 40, x + 10, 260], fill="black")

    return image


@pytest.fixture
def blurry_image():
    """A soft, low-detail image."""

    image = Image.new("RGB", (400, 300), (190, 190, 190))
    draw = ImageDraw.Draw(image)

    draw.ellipse([100, 80, 300, 220], fill=(200, 200, 200))

    return image


@pytest.fixture
def sample_pdf(tmp_path):
    """A small one-page PDF built with Pillow."""

    image = Image.new("RGB", (595, 842), "white")
    draw = ImageDraw.Draw(image)
    draw.rectangle([50, 50, 545, 120], outline="black")

    path = tmp_path / "sample.pdf"
    image.save(path, "PDF", resolution=100)

    return path


@pytest.fixture
def pdf_bytes(sample_pdf):
    """The bytes of the sample PDF."""

    return sample_pdf.read_bytes()


@pytest.fixture
def png_bytes(sharp_image):
    """The bytes of a PNG image."""

    buffer = io.BytesIO()
    sharp_image.save(buffer, format="PNG")

    return buffer.getvalue()
