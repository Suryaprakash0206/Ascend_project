import bcrypt
import secrets
from getpass import getpass

password = getpass("New password (12 to 72 bytes): ").encode()
if not 12 <= len(password) <= 72:
    raise SystemExit("Invalid password length")
print("PASSWORD_HASH=" + bcrypt.hashpw(password, bcrypt.gensalt()).decode())
print("JWT_SECRET=" + secrets.token_urlsafe(48))
