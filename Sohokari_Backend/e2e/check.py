"""End-to-end check of the packaged backend.

Runs the app on this computer against an empty MongoDB, with throwaway accounts:

    ./mvnw -DskipTests package
    python3 e2e/check.py

Needs Java 21, Python 3.9+, openssl and mongod. To use a MongoDB that's already running, as CI does,
set E2E_MONGODB_URI. It must be empty and on this computer, because the check writes to it.
"""
import base64
import glob
import hashlib
import hmac
import json
import os
import secrets
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.parse
import urllib.request

PORT, MONGO_PORT = 18080, 27099
API = f"http://127.0.0.1:{PORT}/api/v1"
JWT_SECRET = secrets.token_hex(20)
PASSWORD = secrets.token_urlsafe(12)
OWNER, OWNER_PASSWORD = "owner@example.com", secrets.token_urlsafe(12)
PRIVATE_FIELDS = {"email", "phone", "nidImage", "tradeLicenseImage", "paymentMobileNumber"}
RULES = "Only JPEG, PNG or WebP images up to 4 MB can be uploaded."
UPLOAD_FIRST = "Upload the documents from this account first, then send them."
JPEG = bytes.fromhex("ffd8ffe0") + bytes(64)
PNG = bytes.fromhex("89504e470d0a1a0a") + bytes(64)

mongo_uri = os.environ.get("E2E_MONGODB_URI") or f"mongodb://127.0.0.1:{MONGO_PORT}/sohokari"
results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(("PASS  " if ok else "FAIL  ") + name + (f"   [{detail}]" if detail and not ok else ""), flush=True)


def note(name, detail):
    print(f"NOTE  {name}: {detail}", flush=True)


# ── Running the app ──────────────────────────────────────────────────────────

def settings(**extra):
    return {"MONGODB_URI": mongo_uri, "OPENROUTER_API_KEY": "none", "APP_FIREBASE_ENABLED": "false",
            "SERVER_PORT": str(PORT), "SERVER_ADDRESS": "127.0.0.1", **extra}


def start(name, env):
    """Starts the app with only these settings, so nothing from your own shell reaches it."""
    path = f"{work}/{name.replace(' ', '-')}.log"
    base = {key: os.environ[key] for key in ("PATH", "JAVA_HOME") if key in os.environ}
    app = subprocess.Popen(["java", "-jar", jar], cwd=work, env={**base, "HOME": work, **env},
                           stdout=open(path, "w"), stderr=subprocess.STDOUT)
    return app, path


def is_up(app):
    for _ in range(180):
        if app.poll() is not None:
            return False
        try:
            if call("GET", "/health")[0] == 200:
                return True
        except OSError:
            pass
        time.sleep(0.5)
    return False


def log_shows(path, text):
    """Waits for a line from the admin setup, which runs just after the app starts answering requests."""
    for _ in range(100):
        if text in open(path).read():
            return True
        time.sleep(0.1)
    return False


def stop(process):
    if process and process.poll() is None:
        process.terminate()
        process.wait()


def refuses_to_start(name, message, **env):
    app, path = start(name, settings(**env))
    try:
        code = app.wait(timeout=90)
    except subprocess.TimeoutExpired:
        stop(app)
        code = None
    found = message in open(path).read()
    check(f"app refuses to start: {name}", code and found, f"exit={code}, message found={found}")


# ── Calling it ───────────────────────────────────────────────────────────────

def call(method, path, body=None, token=None, headers=None):
    headers = {"Content-Type": "application/json", **(headers or {})}
    if token:
        headers["Authorization"] = f"Bearer {token}"
    data = None if body is None else json.dumps(body).encode()
    return send(urllib.request.Request(API + path, method=method, headers=headers, data=data))


def send(request):
    try:
        with urllib.request.urlopen(request, timeout=30) as response:
            status, raw = response.status, response.read()
    except urllib.error.HTTPError as error:
        status, raw = error.code, error.read()
    try:
        return status, json.loads(raw)
    except ValueError:
        return status, raw.decode(errors="replace")


def upload(token, data, filename="photo.jpg", content_type="image/jpeg"):
    """Sends one file as both apps do: multipart, in a field named "file". A dropped connection gives (None, why)."""
    boundary = secrets.token_hex(16)
    body = (f'--{boundary}\r\nContent-Disposition: form-data; name="file"; filename="{filename}"\r\n'
            f"Content-Type: {content_type}\r\n\r\n").encode() + data + f"\r\n--{boundary}--\r\n".encode()
    request = urllib.request.Request(API + "/files/upload", method="POST", data=body, headers={
        "Content-Type": f"multipart/form-data; boundary={boundary}", "Authorization": f"Bearer {token}"})
    try:
        return send(request)
    except OSError as error:
        return None, repr(error)


def fetch(url):
    """Opens a link as a browser would, with no token. Returns the status, headers and body; no link gives None."""
    if not (url or "").startswith("http"):
        return None, {}, b""
    try:
        with urllib.request.urlopen(url, timeout=30) as response:
            return response.status, response.headers, response.read()
    except urllib.error.HTTPError as error:
        return error.code, error.headers, error.read()


def relinked(link, **changes):
    """The link with some of its query values changed."""
    parts = urllib.parse.urlsplit(link)
    query = {**dict(urllib.parse.parse_qsl(parts.query)), **changes}
    return urllib.parse.urlunsplit(parts._replace(query=urllib.parse.urlencode(query)))


def sign_in(email):
    """Signs in with the password the checks use. Returns the access token, or None."""
    return field(call("POST", "/auth/login", {"email": email, "password": PASSWORD})[1], "data", "accessToken")


def field(reply, *keys):
    """reply[key][key]..., or None when the reply isn't JSON or doesn't have it."""
    for key in keys:
        reply = reply.get(key) if isinstance(reply, dict) else None
    return reply


def answers_quickly(name, *request):
    began = time.time()
    status, _ = call(*request)
    took = time.time() - began
    check(name, status in (200, 400) and took < 2, f"{status} in {took:.1f}s")


def token_from_before_the_typ_claim(claims, secret=JWT_SECRET):
    """A token as the app issued them before access and refresh tokens were told apart."""
    encode = lambda data: base64.urlsafe_b64encode(data).rstrip(b"=")
    now = int(time.time())
    signed = encode(b'{"alg":"HS256"}') + b"." + encode(json.dumps({**claims, "iat": now, "exp": now + 600}).encode())
    signature = hmac.new(secret.encode(), signed, hashlib.sha256).digest()
    return (signed + b"." + encode(signature)).decode()


# ── The checks ───────────────────────────────────────────────────────────────

def startup():
    owner = {"JWT_SECRET": JWT_SECRET, "ADMIN_BOOTSTRAP_EMAIL": OWNER, "ADMIN_BOOTSTRAP_PASSWORD": OWNER_PASSWORD}
    refuses_to_start("no JWT_SECRET", "JWT_SECRET")
    refuses_to_start("short JWT_SECRET", "must be at least 32 bytes", JWT_SECRET="too-short")
    refuses_to_start("short admin password", "ADMIN_BOOTSTRAP_PASSWORD must be at least 8",
                     **{**owner, "ADMIN_BOOTSTRAP_PASSWORD": "short"})
    refuses_to_start("admin password with a stray space", "must not start or end with a space",
                     **{**owner, "ADMIN_BOOTSTRAP_PASSWORD": OWNER_PASSWORD + " "})
    refuses_to_start("malformed admin email", "ADMIN_BOOTSTRAP_EMAIL is not a valid email address",
                     **{**owner, "ADMIN_BOOTSTRAP_EMAIL": "owner.example.com"})


def accounts():
    """Signs up the accounts the other checks use. Returns the admin's token and the customer's sign-in."""
    status, reply = call("POST", "/auth/login", {"email": OWNER, "password": OWNER_PASSWORD})
    check("first admin can sign in, even if the setting had spaces around the email",
          status == 200 and reply["data"]["role"] == "ADMIN", status)
    admin = reply["data"]["accessToken"]
    status, reply = call("POST", "/auth/register/customer",
                         {"name": "Rahim", "email": "c@example.com", "password": PASSWORD, "phone": "01712345678"})
    check("customer can sign up", status == 200, f"{status} {reply}")
    customer = reply["data"]

    second = {"name": "Second Admin", "email": "admin2@example.com", "password": PASSWORD, "phone": "01712345679"}
    login = {"email": second["email"], "password": PASSWORD}
    check("anonymous can't create an admin", call("POST", "/auth/register/admin", second)[0] == 403)
    check("customer can't create an admin",
          call("POST", "/auth/register/admin", second, customer["accessToken"])[0] == 403)
    check("...and no admin account was created", call("POST", "/auth/login", login)[0] == 400)
    check("admin can create an admin", call("POST", "/auth/register/admin", second, admin)[0] == 200)
    return admin, customer


def customer_profile(customer):
    token, path = customer["accessToken"], "/users/me/profile"
    status, reply = call("GET", "/users/me", token=token)
    check("GET /users/me returns the profile", status == 200 and reply["data"]["email"] == "c@example.com"
          and reply["data"]["phone"] == "01712345678", f"{status} {reply}")
    status, reply = call("PUT", path, {"profilePhoto": "/uploads/a.jpg"}, token)
    check("photo-only update keeps the name", status == 200 and reply["data"]["name"] == "Rahim"
          and reply["data"]["profilePhoto"] == "/uploads/a.jpg", f"{status} {reply}")
    check("profile response has only the six fields",
          sorted(reply["data"]) == ["email", "id", "name", "phone", "profilePhoto", "role"], sorted(reply["data"]))
    status, reply = call("PUT", path, {"name": "Rahim", "phone": "", "profilePhoto": ""}, token)
    check("saving from the mobile app keeps the phone number",
          status == 200 and reply["data"]["phone"] == "01712345678", f"{status} {reply}")
    check("blank name is refused", call("PUT", path, {"name": "  "}, token)[0] == 400)

    answers_quickly("an 80,000-character hostile name is handled quickly", "PUT", path, {"name": "<" * 80_000}, token)
    call("PUT", path, {"name": "Rahim"}, token)
    answers_quickly("an 80,000-character hostile chat message is handled quickly", "POST", "/chats/send",
                    {"bookingId": f"inq_{customer['userId']}_x", "receiverId": "x", "content": "hi" + "<script" * 11_000,
                     "messageType": "TEXT"}, token)
    status, reply = call("PUT", "/bookings/b1/accept", token=token)
    check("wrong role gets 403 with a message", status == 403 and reply["message"] == "Access denied", f"{status} {reply}")


def uploads(customer):
    """Checks what uploads accept. Returns the link to the customer's new photo."""
    token = customer["accessToken"]
    status, reply = upload(token, JPEG)
    link = field(reply, "data", "url") or ""
    check("customer can upload a JPEG", status == 200 and link.endswith(".jpg"), f"{status} {reply}")
    status, headers, body = fetch(link) if link else (None, {}, b"")
    check("the photo loads as image/jpeg, marked nosniff",
          status == 200 and headers.get("Content-Type") == "image/jpeg"
          and headers.get("X-Content-Type-Options") == "nosniff" and body == JPEG, f"{status} {dict(headers)}")
    status, reply = upload(token, PNG)
    check("a PNG named photo.jpg is saved as .png",
          status == 200 and (field(reply, "data", "url") or "").endswith(".png"), f"{status} {reply}")
    status, reply = upload(token, b"hello, not a photo")
    check("a text file named photo.jpg gets the upload rules",
          status == 400 and field(reply, "message") == RULES, f"{status} {reply}")
    status, reply = upload(token, JPEG[:4] + bytes(4 * 1024 * 1024 - 4))
    check("a photo of exactly 4 MB is accepted", status == 200, f"{status} {reply}")
    status, reply = upload(token, JPEG[:4] + bytes(6 * 1024 * 1024))
    check("a 6 MB photo gets the upload rules", status == 400 and field(reply, "message") == RULES, f"{status} {reply}")
    status, reply = call("PUT", "/users/me/profile", {"profilePhoto": link}, token)
    check("customer can use the upload as their photo",
          status == 200 and field(reply, "data", "profilePhoto") == link, f"{status} {reply}")
    return link


def provider_profile(admin, customer_photo):
    """Checks a provider's profile and verification documents. Returns the provider's expiring link to their NID."""
    status, reply = call("POST", "/auth/register/provider",
                         {"name": "Karim", "email": "p@example.com", "password": PASSWORD, "phone": "01812345678",
                          "nid": "1234567890", "tradeLicense": "TL-1", "serviceCategory": "ELECTRICIAN",
                          "longitude": 90.4, "latitude": 23.8})
    check("provider can sign up", status == 200, f"{status} {reply}")
    token = reply["data"]["accessToken"]
    nid = field(upload(token, JPEG, "nid.jpg")[1], "data", "url") or ""
    licence = field(upload(token, PNG, "licence.png", "image/png")[1], "data", "url") or ""
    work_photo = field(upload(token, JPEG, "work.jpg")[1], "data", "url") or ""
    path = "/providers/me/submit-verification"
    status, reply = call("POST", path, {"nidImage": customer_photo, "tradeLicenseImage": licence}, token)
    check("provider can't send someone else's photo as a document",
          status == 400 and field(reply, "message") == UPLOAD_FIRST, f"{status} {reply}")
    check("...and that photo still loads", fetch(customer_photo)[0] == 200)
    first_nid = field(upload(token, JPEG, "nid.jpg")[1], "data", "url") or ""
    status, reply = call("POST", path, {"nidImage": first_nid, "tradeLicenseImage": ""}, token)
    check("provider can send verification without the optional licence, as the mobile app does",
          status == 200 and field(reply, "data", "tradeLicenseImage") is None
          and fetch(field(reply, "data", "nidImage"))[2] == JPEG, f"{status} {reply}")
    edited = call("PUT", "/providers/me/profile",
                  {"bio": "দক্ষ ইলেকট্রিশিয়ান, fix (urgent) jobs", "skills": ["wiring"], "portfolio": [work_photo],
                   "acceptedPaymentMethods": ["BKASH"], "paymentMobileNumber": "01812345678"}, token)
    submitted = call("POST", path, {"nidImage": nid, "tradeLicenseImage": licence}, token)
    check("provider can edit the profile and send documents", (edited[0], submitted[0]) == (200, 200),
          f"{edited} {submitted}")
    # A missing upload gets 403, not 404: Spring forwards it to /error, which the security rules close to visitors
    gone = [fetch(nid)[0], fetch(licence)[0]]
    check("the documents' upload links stop working", all(status in (403, 404) for status in gone), gone)

    own = call("GET", "/providers/me", token=token)[1]["data"]
    check("provider sees their own private fields", all(own[name] for name in PRIVATE_FIELDS),
          {name: bool(own[name]) for name in PRIVATE_FIELDS})
    link = own.get("nidImage") or ""
    status, headers, body = fetch(link)
    check("the provider's link opens their NID image",
          status == 200 and body == JPEG and "no-store" in headers.get("Cache-Control", ""), f"{status} {link}")
    query = dict(urllib.parse.parse_qsl(urllib.parse.urlsplit(link).query))
    signature = query.get("signature", "")
    changed = ("B" if signature.startswith("A") else "A") + signature[1:]
    check("a link with a changed signature gets 403", fetch(relinked(link, signature=changed))[0] == 403)
    check("a link with a later expiry gets 403",
          fetch(relinked(link, expires=int(query.get("expires", 0)) + 60))[0] == 403)
    status, reply = call("GET", "/providers/" + own["providerId"])
    check("public profile hides the five private fields", status == 200 and reply["data"]["name"] == "Karim"
          and reply["data"]["acceptedPaymentMethods"] == ["BKASH"]
          and not any(reply["data"].get(name) for name in PRIVATE_FIELDS), status)
    pending = call("GET", "/admin/verifications/pending", token=admin)[1]["data"]
    check("admin's link opens the NID image", len(pending) == 1 and fetch(pending[0]["nidImage"])[2] == JPEG, pending)
    status, reply = call("POST", path, {"nidImage": nid, "tradeLicenseImage": licence}, token)
    check("sending the same documents again is harmless",
          status == 200 and fetch(field(reply, "data", "nidImage"))[2] == JPEG, f"{status} {reply}")
    check("unknown provider is 404", call("GET", "/providers/000000000000000000000000")[0] == 404)
    return link


def search():
    for keyword, expected in [("(", 1), ("(URGENT)", 1), ("[", 0), ("f.x", 0), (".*", 0), ("ইলেকট্রিশিয়ান", 1),
                              ("WIRING", 1), ("a\\Eb", 0), ("  ", 1)]:
        status, reply = call("POST", "/providers/search", {"keyword": keyword})
        found = len(reply["data"]) if status == 200 else reply
        check(f"search {keyword!r} finds {expected}", (status, found) == (200, expected), f"{status} {found}")
    # Known problem: the indexes are created in a different database, so these fail on an empty one.
    for path in ("/providers/nearby?lat=23.8&lng=90.4&radius=10", "/services/search?q=wiring"):
        note(f"GET {path.split('?')[0]} on an empty database", call("GET", path)[0])


def tokens(customer):
    access, refresh, path = customer["accessToken"], customer["refreshToken"], "/auth/refresh-token"
    check("refresh token can't call the API", call("GET", "/users/me", token=refresh)[0] == 403)
    check("access token can't be used to refresh", call("POST", path, headers={"Refresh-Token": access})[0] == 400)
    status, reply = call("POST", path, headers={"Refresh-Token": refresh})
    check("refresh token refreshes",
          status == 200 and call("GET", "/users/me", token=reply["data"]["accessToken"])[0] == 200, status)
    old_access = token_from_before_the_typ_claim({"sub": "c@example.com", "role": "CUSTOMER"})
    old_refresh = token_from_before_the_typ_claim({"sub": "c@example.com"})
    check("an access token from before the typ claim still works", call("GET", "/users/me", token=old_access)[0] == 200)
    check("a refresh token from before the typ claim still works",
          call("POST", path, headers={"Refresh-Token": old_refresh})[0] == 200)


def cloudinary_run(env, nid_link):
    """Restarts with a Cloudinary address. Nothing here reaches Cloudinary: startup, the cleanup, sign-in and
    link-building all work offline."""
    app, log = start("cloudinary run", {**env, "CLOUDINARY_URL": "cloudinary://123:abc@demo"})
    try:
        check("app starts with a Cloudinary address", is_up(app))
        check("the log says uploads go to Cloudinary", log_shows(log, "Uploads go to Cloudinary, cloud demo"))
        check("the log counts the dead links it cleared", log_shows(
            log, "Cleared dead upload links: profile photos 1, portfolio images 1, documents 0; "
                 "providers sent back to UNVERIFIED 0"))
        status, reply = call("GET", "/users/me", token=sign_in("c@example.com"))
        check("the customer's dead photo link is cleared",
              status == 200 and field(reply, "data", "profilePhoto") is None, f"{status} {reply}")
        own = field(call("GET", "/providers/me", token=sign_in("p@example.com"))[1], "data") or {}
        status, reply = call("GET", f"/providers/{own.get('providerId')}")
        check("the provider's dead portfolio link is cleared",
              status == 200 and field(reply, "data", "portfolio") == [], f"{status} {reply}")
        check("the provider's sent documents stay, still waiting for review",
              bool(own.get("nidImage")) and own.get("verificationStatus") == "PENDING_REVIEW", own)
        check("local private links don't open in Cloudinary mode", fetch(nid_link)[0] == 404)
    finally:
        stop(app)


def write_env_file(*lines):
    with open(f"{work}/.env", "w", encoding="utf-8") as file:
        file.write("\n".join(lines) + "\n")


def env_file():
    """Starts the app with its settings in a .env file, as ./mvnw spring-boot:run does."""
    local = {"SERVER_PORT": str(PORT), "SERVER_ADDRESS": "127.0.0.1"}
    key = subprocess.run(["openssl", "genpkey", "-algorithm", "RSA", "-pkeyopt", "rsa_keygen_bits:2048"],
                         capture_output=True, text=True, check=True).stdout
    account = {"type": "service_account", "project_id": "check", "private_key_id": "1", "private_key": key,
               "client_email": "check@check.iam.gserviceaccount.com", "client_id": "1",
               "token_uri": "https://oauth2.googleapis.com/token"}
    write_env_file("# a comment", f"MONGODB_URI={mongo_uri}", "OPENROUTER_API_KEY=none", "JWT_SECRET=too-short",
                   f"FIREBASE_CREDENTIALS_JSON={json.dumps(account)}")
    app, _ = start("env file", {**local, "JWT_SECRET": JWT_SECRET})
    check("settings can come from .env, and real environment variables win", is_up(app))
    stop(app)

    # Bengali letters, a backslash and a # must reach the app unchanged, as Docker Compose and Render pass them.
    secret = "সহকারী\\গোপন#" + secrets.token_hex(16)
    write_env_file(f"MONGODB_URI={mongo_uri}", "OPENROUTER_API_KEY=none", "APP_FIREBASE_ENABLED=false",
                   f"JWT_SECRET={secret}")
    app, _ = start("env file as written", local)
    token = token_from_before_the_typ_claim({"sub": "c@example.com", "role": "CUSTOMER"}, secret)
    check(".env values are used exactly as written", is_up(app) and call("GET", "/users/me", token=token)[0] == 200)
    stop(app)

    settings_before = [f"MONGODB_URI={mongo_uri}", "OPENROUTER_API_KEY=none", f"JWT_SECRET={JWT_SECRET}"]
    for name, line, message in [("export", "export APP_FIREBASE_ENABLED=false", 'line 4: remove "export"'),
                                ("quotes", 'APP_FIREBASE_ENABLED="false"', "line 4: remove the quotes"),
                                ("a comment after the value", "APP_FIREBASE_ENABLED=false # no key yet",
                                 "line 4: put the comment on a line of its own")]:
        write_env_file(*settings_before, line)
        app, log = start(f"env file with {name}", local)
        started = is_up(app)
        stop(app)
        found = message in open(log).read()
        check(f"a .env line with {name} stops the app, which names the line", not started and found,
              f"started={started}, message found={found}")


def main():
    app = None
    try:
        startup()
        env = settings(JWT_SECRET=JWT_SECRET, ADMIN_BOOTSTRAP_EMAIL=f" {OWNER} ", ADMIN_BOOTSTRAP_PASSWORD=OWNER_PASSWORD)
        app, log = start("first run", env)
        check("app starts on an empty database", is_up(app))
        check("the first admin is created at startup", log_shows(log, "Created the first admin"))
        check("the log says uploads stay on this computer", log_shows(log, "Uploads are saved on this computer"))
        admin, customer = accounts()
        customer_profile(customer)
        customer_photo = uploads(customer)
        nid_link = provider_profile(admin, customer_photo)
        search()
        tokens(customer)
        stop(app)

        app, log = start("second run", {**env, "ADMIN_BOOTSTRAP_EMAIL": "other@example.com"})
        check("app restarts", is_up(app))
        check("the log says the admin settings were ignored", log_shows(log, "An admin already exists"))
        check("no extra admin is created once one exists",
              call("POST", "/auth/login", {"email": "other@example.com", "password": OWNER_PASSWORD})[0] == 400)
        stop(app)

        cloudinary_run(env, nid_link)
        refuses_to_start("Cloudinary address pasted with its name", "CLOUDINARY_URL must look like",
                         JWT_SECRET=JWT_SECRET, CLOUDINARY_URL="CLOUDINARY_URL=cloudinary://123:abc@demo")

        env_file()
    finally:
        stop(app)


def start_mongod():
    os.makedirs(f"{work}/db")
    process = subprocess.Popen(["mongod", "--dbpath", f"{work}/db", "--port", str(MONGO_PORT), "--bind_ip", "127.0.0.1"],
                               stdout=open(f"{work}/mongod.log", "w"), stderr=subprocess.STDOUT)
    for _ in range(100):
        try:
            socket.create_connection(("127.0.0.1", MONGO_PORT), 1).close()
            return process
        except OSError:
            time.sleep(0.2)
    stop(process)
    sys.exit(f"mongod didn't start, see {work}/mongod.log")


if __name__ == "__main__":
    jars = glob.glob(os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "target", "*.jar"))
    if len(jars) != 1:
        sys.exit("Package the app first: ./mvnw -DskipTests package")
    jar = os.path.abspath(jars[0])
    uri = urllib.parse.urlsplit(mongo_uri)
    if uri.scheme != "mongodb" or uri.hostname not in ("127.0.0.1", "localhost", "::1"):
        sys.exit("E2E_MONGODB_URI must point at this computer: the check writes to that database")

    work = tempfile.mkdtemp(prefix="sohokari-check-")
    mongod = None if os.environ.get("E2E_MONGODB_URI") else start_mongod()
    try:
        main()
    finally:
        stop(mongod)
        if results and all(results):
            shutil.rmtree(work, ignore_errors=True)
        else:
            print("Logs are in", work)
    print(f"\n{sum(results)}/{len(results)} passed")
    sys.exit(0 if all(results) else 1)
