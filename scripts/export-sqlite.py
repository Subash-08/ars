import base64
import json
import pathlib
import sqlite3
import sys

TABLES = ("AdminUser", "Lead", "PageView", "Product", "Category", "Offer", "Banner", "CustomerStory")


def encode(value):
    if isinstance(value, bytes):
        return {"base64": base64.b64encode(value).decode("ascii")}
    raise TypeError("Unsupported SQLite value")


source = pathlib.Path(sys.argv[1]).resolve(strict=True)
with sqlite3.connect(source.as_uri() + "?mode=ro", uri=True) as db:
    db.row_factory = sqlite3.Row
    db.execute("BEGIN")
    records = {table: [dict(row) for row in db.execute(f'SELECT * FROM "{table}"')] for table in TABLES}
    print(json.dumps(records, default=encode, ensure_ascii=True))
