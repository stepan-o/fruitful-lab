"""Execute the actual migration/queries against SQLite for the D1 contract tests."""
import json
import sqlite3
import sys

payload = json.load(sys.stdin)
connection = sqlite3.connect(payload["database"])
connection.row_factory = sqlite3.Row
try:
    if "migration" in payload:
        connection.executescript(payload["migration"])
        results = []
    else:
        results = []
        for statement in payload["statements"]:
            cursor = connection.execute(statement["sql"], statement["values"])
            rows = [dict(row) for row in cursor.fetchall()] if cursor.description else []
            results.append({"results": rows, "success": True, "meta": {"changes": cursor.rowcount}})
    connection.commit()
    print(json.dumps(results))
finally:
    connection.close()
