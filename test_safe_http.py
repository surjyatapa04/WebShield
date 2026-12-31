
import unittest
from unittest.mock import patch, MagicMock

from backend.safe_http import safe_http_get, MAX_RESPONSE_BYTES


class TestSafeHTTP(unittest.TestCase):

    @patch("backend.safe_http.http.client.HTTPResponse")
    @patch("backend.safe_http.socket.create_connection")
    @patch("backend.safe_http.resolve_public_addresses")
    def test_successful_request(
        self, mock_dns, mock_connect, mock_response
    ):
        mock_dns.return_value = ["1.1.1.1"]

        fake_socket = MagicMock()
        mock_connect.return_value = fake_socket

        response = MagicMock()
        response.status = 200
        response.reason = "OK"
        response.getheaders.return_value = [
            ("Content-Type", "text/html")
        ]
        response.read.return_value = b"Hello WebShield"

        mock_response.return_value = response

        result = safe_http_get("http://example.com")

        self.assertEqual(result["status_code"], 200)
        self.assertEqual(result["body"], b"Hello WebShield")

        mock_connect.assert_called_once_with(
            ("1.1.1.1", 80),
            timeout=5
        )

    @patch("backend.safe_http.resolve_public_addresses")
    def test_reject_unsafe_destination(self, mock_dns):
        mock_dns.side_effect = ValueError(
            "Non-public IP address is not allowed."
        )

        with self.assertRaises(ValueError):
            safe_http_get("http://example.com")

    @patch("backend.safe_http.http.client.HTTPResponse")
    @patch("backend.safe_http.socket.create_connection")
    @patch("backend.safe_http.resolve_public_addresses")
    def test_response_size_limit(
        self, mock_dns, mock_connect, mock_response
    ):
        mock_dns.return_value = ["1.1.1.1"]

        fake_socket = MagicMock()
        mock_connect.return_value = fake_socket

        response = MagicMock()
        response.status = 200
        response.reason = "OK"
        response.read.return_value = (
            b"A" * (MAX_RESPONSE_BYTES + 1)
        )

        mock_response.return_value = response

        with self.assertRaises(ValueError):
            safe_http_get("http://example.com")

    @patch("backend.safe_http.http.client.HTTPResponse")
    @patch("backend.safe_http.socket.create_connection")
    @patch("backend.safe_http.resolve_public_addresses")
    def test_redirect_is_not_followed(
        self, mock_dns, mock_connect, mock_response
    ):
        mock_dns.return_value = ["1.1.1.1"]

        fake_socket = MagicMock()
        mock_connect.return_value = fake_socket

        response = MagicMock()
        response.status = 302
        response.reason = "Found"
        response.getheaders.return_value = [
            ("Location", "http://127.0.0.1")
        ]
        response.read.return_value = b""

        mock_response.return_value = response

        result = safe_http_get("http://example.com")

        self.assertEqual(result["status_code"], 302)
        mock_connect.assert_called_once()

    @patch("backend.safe_http.socket.create_connection")
    @patch("backend.safe_http.resolve_public_addresses")
    def test_connection_failure(self, mock_dns, mock_connect):
        mock_dns.return_value = ["1.1.1.1"]
        mock_connect.side_effect = OSError("Connection failed")

        with self.assertRaises(ValueError):
            safe_http_get("http://example.com")


if __name__ == "__main__":
    unittest.main(verbosity=2)
