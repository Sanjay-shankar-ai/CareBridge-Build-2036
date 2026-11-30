from pathlib import Path

from ..seed import generate_sample_report_files


def get_sample_report_bytes(variant: str = "normal") -> tuple[bytes, str, str]:
    assets = generate_sample_report_files()
    if variant == "critical":
        path: Path = assets["critical_pdf"]
        return path.read_bytes(), "sample_critical_report.pdf", "application/pdf"
    path = assets["normal_pdf"]
    return path.read_bytes(), "sample_lab_report.pdf", "application/pdf"
