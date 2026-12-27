"""İsteğe bağlı taşınabilir sürümü sabit dosya tarihleriyle paketle."""
from pathlib import Path
from zipfile import ZipFile, ZipInfo, ZIP_DEFLATED

root=Path(__file__).resolve().parent.parent
destination=root/"indir"/"FormaStudio-AVIF.zip"
destination.parent.mkdir(exist_ok=True)
with ZipFile(destination,"w") as archive:
    names=["FormaStudio-AVIF.html","KILAVUZ.md","THIRD_PARTY_LICENSES.md"]
    names.extend(path.relative_to(root).as_posix() for path in sorted((root/"avif/notices").glob("*.txt")))
    for name in names:
        entry=ZipInfo(name)
        entry.create_system=3
        entry.external_attr=0o100644 << 16
        archive.writestr(entry,(root/name).read_bytes(),compress_type=ZIP_DEFLATED,compresslevel=9)
