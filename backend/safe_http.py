
import http.client
import socket
import ssl

from urllib.parse import urlsplit

from backend.url_validation import resolve_public_addresses


CONNECT_TIMEOUT = 5
MAX_RESPONSE_BYTES = 1024 * 1024  # 1 MB


def safe_http_get(url: str) -> dict:
    """
    Send a GET request to a previously validated public destination.

    Connects directly to a validated IP address to avoid resolving
    the hostname again during connection.

    Redirects are NOT followed automatically.
    """

    # Resolve and validate all destination IP addresses.
    addresses = resolve_public_addresses(url)

    parsed = urlsplit(url)

    hostname = parsed.hostname
    scheme = parsed.scheme.lower()
    port = parsed.port or (443 if scheme == "https" else 80)

    # Construct the request path.
    request_path = parsed.path or "/"

    if parsed.query:
        request_path += "?" + parsed.query

    # Construct the Host header.
    host_header = hostname

    if ":" in hostname and not hostname.startswith("["):
        host_header = f"[{hostname}]"

    if port not in (80, 443):
        host_header += f":{port}"

    # Verify HTTPS certificates using the system trust store.
    tls_context = ssl.create_default_context()

    last_error = None

    # Try only the IP addresses validated earlier.
    for address in addresses:
        connection = None
        active_socket = None

        try:
            connection = socket.create_connection(
                (address, port),
                timeout=CONNECT_TIMEOUT
            )

            active_socket = connection
            active_socket.settimeout(CONNECT_TIMEOUT)

            # Preserve hostname verification and TLS SNI.
            if scheme == "https":
                active_socket = tls_context.wrap_socket(
                    connection,
                    server_hostname=hostname
                )

            request = (
                f"GET {request_path} HTTP/1.1\r\n"
                f"Host: {host_header}\r\n"
                "User-Agent: WebShield-Security-Scanner/1.0\r\n"
                "Accept: */*\r\n"
                "Accept-Encoding: identity\r\n"
                "Connection: close\r\n"
                "\r\n"
            )

            active_socket.sendall(request.encode("ascii"))

            response = http.client.HTTPResponse(active_socket)
            response.begin()

            # Read only slightly more than our allowed limit.
            body = response.read(MAX_RESPONSE_BYTES + 1)

            if len(body) > MAX_RESPONSE_BYTES:
                raise ValueError(
                    "Website response exceeds the 1 MB limit."
                )

            return {
            "status_code": response.status,
            "reason": response.reason,
            "headers": dict(response.getheaders()),
            "set_cookie_headers": response.headers.get_all("Set-Cookie") or [],
            "body": body
                }

        except ValueError:
            raise

        except (OSError, ssl.SSLError, http.client.HTTPException) as error:
            last_error = error

        finally:
            if active_socket is not None:
                active_socket.close()

            if connection is not None and connection is not active_socket:
                connection.close()

    raise ValueError(
        f"Unable to safely connect to the website: {last_error}"
    )
