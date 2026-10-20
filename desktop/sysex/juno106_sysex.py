"""Roland Juno-106 SysEx, as documented in the MIDI implementation text (pasted by the user).

Only the documented layouts are implemented:
  Control change (single control):  F0 41 32 0n cc vv F7        (cc 0x00-0x11, 0-based)
  Bank/patch change (whole patch):  F0 41 30 0n pp dd*18 F7     (controls 1-18, 1-based)

Open questions from the spec, kept out of the code on purpose:
  - Its example "F0 41 32 00 01 40 F7" uses control 01, which the table calls LFO delay,
    while the comment says LFO rate. This code follows the table.
  - The spec only documents what the Juno transmits. Receiving is implied, not specified.
  - The "31 = Manual mode" variant of 0x30 has no byte layout given, so it is not handled.
"""

SYSEX_START, SYSEX_END = 0xF0, 0xF7
ROLAND_ID = 0x41
MSG_CONTROL_CHANGE = 0x32
MSG_PATCH = 0x30

CONTROLS = [  # 0-based, as used by the 0x32 message
    "LFO rate", "LFO delay", "DCO LFO", "DCO PWM", "DCO Noise", "VCF Freq", "VCF Res", "VCF Env",
    "VCF LFO", "VCF Kybd", "VCA Level", "ENV A", "ENV D", "ENV S", "ENV R", "DCO SUB",
    "Switches 1", "Switches 2",
]
PATCH_CONTROLS = 18  # the 0x30 message carries controls 1-18 in that order


def _check_channel(channel):
    if not 0 <= channel <= 0x0F:
        raise ValueError(f"MIDI channel out of range: {channel}")


def _check_data(value):
    if not 0 <= value <= 0x7F:
        raise ValueError(f"SysEx data byte out of range: {value}")


def encode_control(channel, control, value):
    """One control: control is a 0-based index into CONTROLS, value 0-127."""
    _check_channel(channel)
    if not 0 <= control < len(CONTROLS):
        raise ValueError(f"control out of range: {control}")
    _check_data(value)
    return bytes([SYSEX_START, ROLAND_ID, MSG_CONTROL_CHANGE, channel, control, value, SYSEX_END])


def encode_patch(channel, patch, values):
    """A whole patch. patch 0-127 (0-63 = bank A, 64-127 = bank B), values = 18 numbers 0-127."""
    _check_channel(channel)
    if not 0 <= patch <= 0x7F:
        raise ValueError(f"patch out of range: {patch}")
    if len(values) != PATCH_CONTROLS:
        raise ValueError(f"a patch needs {PATCH_CONTROLS} values, got {len(values)}")
    for v in values:
        _check_data(v)
    return bytes([SYSEX_START, ROLAND_ID, MSG_PATCH, channel, patch, *values, SYSEX_END])


def decode(msg):
    """Parse a message from the Juno. Returns a dict, or None if it isn't a layout we know."""
    msg = bytes(msg)
    if len(msg) < 3 or msg[0] != SYSEX_START or msg[-1] != SYSEX_END or msg[1] != ROLAND_ID:
        return None
    if msg[2] == MSG_CONTROL_CHANGE and len(msg) == 7:
        control = msg[4]
        return {"type": "control", "channel": msg[3] & 0x0F, "control": control,
                "name": CONTROLS[control] if control < len(CONTROLS) else "?", "value": msg[5]}
    if msg[2] == MSG_PATCH and len(msg) == 3 + 2 + PATCH_CONTROLS + 1:
        return {"type": "patch", "channel": msg[3] & 0x0F, "patch": msg[4],
                "values": list(msg[5:5 + PATCH_CONTROLS])}
    return None
