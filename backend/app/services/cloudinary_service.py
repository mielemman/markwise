from urllib.parse import unquote, urlparse

import cloudinary
import cloudinary.uploader

from app.config import settings


def credentials_from_url(url: str) -> dict:
    """Split cloudinary://API_KEY:API_SECRET@CLOUD_NAME into config values."""
    parsed = urlparse(url.strip())
    if parsed.scheme != "cloudinary" or "@" not in parsed.netloc:
        return {}
    return {
        "cloud_name": parsed.netloc.rsplit("@", 1)[1],
        "api_key": unquote(parsed.username or ""),
        "api_secret": unquote(parsed.password or ""),
        "secure": True,
    }


# config(cloudinary_url=...) is not parsed by the SDK, so set each value.
cloudinary.config(**credentials_from_url(settings.CLOUDINARY_URL or ""))


class CloudinaryService:

    @staticmethod
    def upload_image(file_path: str):

        result = cloudinary.uploader.upload(
            file_path,
            folder="markwise/scans",
            quality="auto",
            fetch_format="auto",
        )

        return {
            "url": result["secure_url"],
            "public_id": result["public_id"],
        }

    @staticmethod
    def delete_image(public_id: str):

        cloudinary.uploader.destroy(public_id)