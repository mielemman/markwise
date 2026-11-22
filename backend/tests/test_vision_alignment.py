import cv2
import numpy as np
import pytest

from app.services.vision import VisionEngine

PAPER_W, PAPER_H = 595, 842


def _sheet_with_markers(centers, size=30, canvas=(800, 800)):
    img = np.full((canvas[1], canvas[0], 3), 255, dtype=np.uint8)
    half = size // 2
    for cx, cy in centers:
        cv2.rectangle(img, (cx - half, cy - half), (cx + half, cy + half), (0, 0, 0), -1)
    return img


def misaligned_sheet_png() -> bytes:
    """Four square markers whose outline is a triangle (three corners)."""
    img = _sheet_with_markers([(100, 100), (400, 100), (700, 100), (400, 700)])
    ok, buf = cv2.imencode(".png", img)
    assert ok
    return buf.tobytes()


def test_four_markers_without_four_corner_outline_raises_sheet_alignment_error():
    from app.services.vision import SheetAlignmentError

    img = cv2.imdecode(np.frombuffer(misaligned_sheet_png(), np.uint8), cv2.IMREAD_COLOR)
    with pytest.raises(SheetAlignmentError):
        VisionEngine.align_image(img, PAPER_W, PAPER_H)


def test_fewer_than_four_markers_still_uses_fallback():
    img = _sheet_with_markers([(100, 100), (700, 100)])
    out = VisionEngine.align_image(img, PAPER_W, PAPER_H)
    assert out.shape == (PAPER_H, PAPER_W, 3)
