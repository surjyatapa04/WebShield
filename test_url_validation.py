
import unittest

from backend.url_validation import validate_target_url


class TestURLValidation(unittest.TestCase):

    def test_valid_https_url(self):
        result = validate_target_url("https://example.com")
        self.assertEqual(result, "https://example.com")

    def test_valid_http_url(self):
        result = validate_target_url("http://example.com")
        self.assertEqual(result, "http://example.com")

    def test_reject_ftp(self):
        with self.assertRaises(ValueError):
            validate_target_url("ftp://example.com")

    def test_reject_localhost(self):
        with self.assertRaises(ValueError):
            validate_target_url("http://localhost")

    def test_reject_private_ip(self):
        with self.assertRaises(ValueError):
            validate_target_url("http://192.168.1.1")

    def test_reject_credentials(self):
        with self.assertRaises(ValueError):
            validate_target_url("https://user:password@example.com")

    def test_reject_missing_hostname(self):
        with self.assertRaises(ValueError):
            validate_target_url("https://")

    def test_reject_invalid_port(self):
        with self.assertRaises(ValueError):
            validate_target_url("https://example.com:99999")

    def test_reject_empty_url(self):
        with self.assertRaises(ValueError):
            validate_target_url("")

    def test_reject_single_label_hostname(self):
        with self.assertRaises(ValueError):
            validate_target_url("http://myserver")


if __name__ == "__main__":
    unittest.main(verbosity=2)
