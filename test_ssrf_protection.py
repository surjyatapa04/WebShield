
import unittest
from unittest.mock import patch

from backend.url_validation import resolve_public_addresses


class TestSSRFProtection(unittest.TestCase):

    @patch("backend.url_validation.socket.getaddrinfo")
    def test_accept_public_ip(self, mock_dns):
        mock_dns.return_value = [
            (2, 1, 6, "", ("1.1.1.1", 443))
        ]

        result = resolve_public_addresses("https://example.com")

        self.assertEqual(result, ["1.1.1.1"])

    @patch("backend.url_validation.socket.getaddrinfo")
    def test_reject_private_ip(self, mock_dns):
        mock_dns.return_value = [
            (2, 1, 6, "", ("192.168.1.10", 443))
        ]

        with self.assertRaises(ValueError):
            resolve_public_addresses("https://example.com")

    @patch("backend.url_validation.socket.getaddrinfo")
    def test_reject_mixed_public_and_private_ips(self, mock_dns):
        mock_dns.return_value = [
            (2, 1, 6, "", ("1.1.1.1", 443)),
            (2, 1, 6, "", ("10.0.0.5", 443))
        ]

        with self.assertRaises(ValueError):
            resolve_public_addresses("https://example.com")

    @patch("backend.url_validation.socket.getaddrinfo")
    def test_reject_localhost(self, mock_dns):
        with self.assertRaises(ValueError):
            resolve_public_addresses("http://localhost")

        mock_dns.assert_not_called()

    @patch("backend.url_validation.socket.getaddrinfo")
    def test_reject_private_ip_literal(self, mock_dns):
        with self.assertRaises(ValueError):
            resolve_public_addresses("http://127.0.0.1")

        mock_dns.assert_not_called()

    @patch("backend.url_validation.socket.getaddrinfo")
    def test_reject_dns_failure(self, mock_dns):
        import socket

        mock_dns.side_effect = socket.gaierror("DNS failure")

        with self.assertRaises(ValueError):
            resolve_public_addresses("https://example.com")

    @patch("backend.url_validation.socket.getaddrinfo")
    def test_reject_empty_dns_result(self, mock_dns):
        mock_dns.return_value = []

        with self.assertRaises(ValueError):
            resolve_public_addresses("https://example.com")


if __name__ == "__main__":
    unittest.main(verbosity=2)
