from pathlib import Path

from pdf2image import convert_from_path


# =========================================================
# Poppler configuration
# =========================================================
#
# Linux images (the Dockerfile) install Poppler in the
# system PATH, so no path is needed there.
#
# Windows and macOS users can point POPPLER_PATH at their
# Poppler "bin" directory, for example:
#
#     POPPLER_PATH=C:\poppler\Library\bin
#
# =========================================================

def resolve_poppler_path():
    """
    Return the configured Poppler directory, or None when
    Poppler is available on the system PATH.
    """

    import os

    configured = os.environ.get("POPPLER_PATH")

    if not configured:
        return None

    poppler_path = Path(configured).expanduser()

    if not poppler_path.is_dir():
        raise FileNotFoundError(
            f"POPPLER_PATH does not point to a directory: {configured}"
        )

    return poppler_path


# =========================================================
# Render PDF pages
# =========================================================

def render_pdf_pages(
    file_path: str,
    dpi: int = 200
):
    """
    Convert every PDF page into a PIL image.
    """

    pdf_path = Path(file_path).expanduser()

    if not pdf_path.is_absolute():
        pdf_path = Path.cwd() / pdf_path

    pdf_path = pdf_path.resolve()

    # -----------------------------------------------------
    # Validate PDF
    # -----------------------------------------------------

    if not pdf_path.exists():
        raise FileNotFoundError(
            f"PDF file not found: {pdf_path}"
        )

    if not pdf_path.is_file():
        raise ValueError(
            f"Path is not a file: {pdf_path}"
        )

    if pdf_path.suffix.lower() != ".pdf":
        raise ValueError(
            f"Expected PDF file, got: "
            f"{pdf_path.suffix}"
        )

    if pdf_path.stat().st_size == 0:
        raise ValueError(
            f"PDF file is empty: {pdf_path}"
        )

    poppler_path = resolve_poppler_path()

    # -----------------------------------------------------
    # Render
    # -----------------------------------------------------

    try:

        pages = convert_from_path(
            str(pdf_path),
            dpi=dpi,
            fmt="png",
            poppler_path=(
                str(poppler_path)
                if poppler_path
                else None
            ),
            thread_count=1
        )

    except Exception as exc:

        raise RuntimeError(
            "Failed to render PDF. "
            f"PDF: {pdf_path}. "
            "Poppler is required: install it and add it to PATH, "
            "or set POPPLER_PATH. "
            f"Original error: {exc}"
        ) from exc

    # -----------------------------------------------------
    # Verify result
    # -----------------------------------------------------

    if not pages:
        raise RuntimeError(
            f"No pages were rendered from "
            f"{pdf_path}"
        )

    return pages
