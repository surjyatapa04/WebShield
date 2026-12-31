
from urllib.parse import urlsplit
import ipaddress
import re
import socket

def validate_target_url(url: str) -> str:
    """
    Validate the basic structure and safety of a target URL.

    Returns the URL if valid.
    Raises ValueError if invalid.
    """

    if not isinstance(url, str) or not url.strip():
        raise ValueError("URL cannot be empty.")

    url = url.strip()

    # Reject whitespace and control characters
    if any(char.isspace() or ord(char) < 32 for char in url):
        raise ValueError("URL contains invalid characters.")

    try:
        parsed = urlsplit(url)
    except ValueError:
        raise ValueError("Invalid URL format.")

    # Allow only HTTP and HTTPS
    if parsed.scheme.lower() not in ("http", "https"):
        raise ValueError("Only HTTP and HTTPS URLs are allowed.")

    # A hostname must exist
    hostname = parsed.hostname

    if not hostname:
        raise ValueError("URL must contain a hostname.")

    # Reject URLs containing usernames or passwords
    if parsed.username is not None or parsed.password is not None:
        raise ValueError("URLs containing credentials are not allowed.")

    # Validate port number
    try:
        port = parsed.port
    except ValueError:
        raise ValueError("Invalid port number.")

    if port is not None and not (1 <= port <= 65535):
        raise ValueError("Port must be between 1 and 65535.")

    hostname = hostname.rstrip(".").lower()

    # Reject local hostnames
    if (
        hostname == "localhost"
        or hostname.endswith(".localhost")
        or hostname.endswith(".local")
    ):
        raise ValueError("Local hostnames are not allowed.")

    # Reject private or non-public IP addresses
    try:
        ip = ipaddress.ip_address(hostname)

        if not ip.is_global:
            raise ValueError("Non-public IP addresses are not allowed.")

    except ValueError as error:
        if str(error) == "Non-public IP addresses are not allowed.":
            raise

        # If it is not an IP address, validate it as a domain name.
        try:
            ascii_hostname = hostname.encode("idna").decode("ascii")
        except UnicodeError:
            raise ValueError("Invalid hostname.")

        if len(ascii_hostname) > 253:
            raise ValueError("Hostname is too long.")

        labels = ascii_hostname.split(".")

        if len(labels) < 2:
            raise ValueError("A fully qualified domain name is required.")

        label_pattern = re.compile(
            r"^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?$"
        )

        if any(not label_pattern.fullmatch(label) for label in labels):
            raise ValueError("Invalid domain name.")

    return url

def resolve_public_addresses(url: str) -> list[str]:
    """
    Resolve a URL's hostname and reject non-public IP addresses.

    Returns validated IP addresses.
    Raises ValueError if any resolved address is unsafe.
    """

    # First validate the URL structure.
    validate_target_url(url)

    parsed = urlsplit(url)
    hostname = parsed.hostname

    # Use the explicit port, or the default HTTP/HTTPS port.
    port = parsed.port or (443 if parsed.scheme.lower() == "https" else 80)

    # Handle URLs that already contain an IP address.
    try:
        direct_ip = ipaddress.ip_address(hostname)

        if not direct_ip.is_global:
            raise ValueError("Non-public IP address is not allowed.")

        return [str(direct_ip)]

    except ValueError as error:
        if str(error) == "Non-public IP address is not allowed.":
            raise

    # Resolve the domain name using DNS.
    try:
        results = socket.getaddrinfo(
            hostname,
            port,
            type=socket.SOCK_STREAM
        )
    except (socket.gaierror, OSError):
        raise ValueError("Unable to resolve the hostname.")

    if not results:
        raise ValueError("Hostname did not resolve to any IP address.")

    public_addresses = []

    for result in results:
        address = result[4][0]

        try:
            ip = ipaddress.ip_address(address)
        except ValueError:
            raise ValueError("DNS returned an invalid IP address.")

        # Reject the entire hostname if even one result is unsafe.
        if not ip.is_global:
            raise ValueError(
                "Hostname resolves to a non-public IP address."
            )

        if str(ip) not in public_addresses:
            public_addresses.append(str(ip))

    return public_addresses
