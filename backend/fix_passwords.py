import os
import bcrypt
import pymysql
from pathlib import Path
from dotenv import load_dotenv

# .env ????
for p in [Path(__file__).resolve().parent / ".env", Path(__file__).resolve().parent.parent / ".env"]:
    if p.exists():
        load_dotenv(p)

host = os.getenv("MYSQL_HOST") or os.getenv("DB_HOST") or "localhost"
user = os.getenv("MYSQL_USER") or os.getenv("DB_USER") or "root"
password = os.getenv("MYSQL_PASSWORD") or os.getenv("DB_PASSWORD") or ""
port = int(os.getenv("MYSQL_PORT") or os.getenv("DB_PORT") or 3306)
database = os.getenv("MYSQL_DATABASE") or os.getenv("DB_NAME") or "bustrack_aiii"

new_password = "Rutu@9172"
hashed = bcrypt.hashpw(new_password.encode("utf-8"), bcrypt.gensalt(12)).decode("utf-8")

conn = pymysql.connect(host=host, user=user, password=password, port=port, database=database)
try:
    with conn.cursor() as cur:
        cur.execute(
            "UPDATE users SET password_hash=%s WHERE email IN (%s, %s)",
            (hashed, "rutujdhere2005@gmail.com", "passenger1@example.com")
        )
        conn.commit()
        cur.execute(
            "SELECT email, role, LENGTH(password_hash) FROM users WHERE email IN (%s, %s)",
            ("rutujdhere2005@gmail.com", "passenger1@example.com")
        )
        rows = cur.fetchall()
        for r in rows:
            print("? Updated:", r)
finally:
    conn.close()

print("?? Password fixed! Now login with password:", new_password)
