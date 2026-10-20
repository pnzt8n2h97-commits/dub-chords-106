import unittest

import juno106_sysex as j


class ControlChange(unittest.TestCase):
    def test_layout_matches_table(self):
        # table: F0 41 32 0n cc vv F7
        self.assertEqual(j.encode_control(0, 0x00, 0x40), bytes([0xF0, 0x41, 0x32, 0x00, 0x00, 0x40, 0xF7]))

    def test_spec_example_is_control_01_not_lfo_rate(self):
        # the spec's example bytes decode to control 01 (LFO delay per the table)
        d = j.decode(bytes.fromhex("F0 41 32 00 01 40 F7"))
        self.assertEqual((d["control"], d["name"], d["value"]), (1, "LFO delay", 0x40))

    def test_round_trip_every_control(self):
        for c in range(len(j.CONTROLS)):
            for v in (0, 64, 127):
                d = j.decode(j.encode_control(5, c, v))
                self.assertEqual((d["type"], d["channel"], d["control"], d["value"]), ("control", 5, c, v))

    def test_rejects_bad_values(self):
        with self.assertRaises(ValueError): j.encode_control(16, 0, 0)
        with self.assertRaises(ValueError): j.encode_control(0, 18, 0)
        with self.assertRaises(ValueError): j.encode_control(0, 0, 128)


class Patch(unittest.TestCase):
    def test_length_is_24_bytes(self):
        msg = j.encode_patch(0, 0, [0] * 18)
        self.assertEqual(len(msg), 24)  # F0 41 30 0n pp + 18 + F7

    def test_round_trip(self):
        values = [i * 7 % 128 for i in range(18)]
        d = j.decode(j.encode_patch(3, 100, values))
        self.assertEqual((d["type"], d["channel"], d["patch"], d["values"]), ("patch", 3, 100, values))

    def test_patch_numbering_bank_a_b(self):
        # table: 0-63 bank A, 64-127 bank B. Stored as given, the code doesn't map to names.
        self.assertEqual(j.decode(j.encode_patch(0, 63, [0] * 18))["patch"], 63)
        self.assertEqual(j.decode(j.encode_patch(0, 64, [0] * 18))["patch"], 64)

    def test_rejects_wrong_count(self):
        with self.assertRaises(ValueError): j.encode_patch(0, 0, [0] * 17)


class Decode(unittest.TestCase):
    def test_ignores_unknown_and_malformed(self):
        self.assertIsNone(j.decode(bytes.fromhex("F0 41 31 00 F7")))   # Manual-mode variant: layout not given
        self.assertIsNone(j.decode(bytes.fromhex("F0 42 32 00 01 40 F7")))  # not Roland
        self.assertIsNone(j.decode(bytes.fromhex("F0 41 32 00 01 40")))     # no F7
        self.assertIsNone(j.decode(b""))


if __name__ == "__main__":
    unittest.main()
