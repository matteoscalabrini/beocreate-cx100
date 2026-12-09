"""ADAU145x 8.24 fixed point: signed 32-bit words, value = word / 2^24."""

_SCALE = 1 << 24


def to_float(word: int) -> float:
    word &= 0xFFFFFFFF
    if word & 0x80000000:
        word -= 1 << 32
    return word / _SCALE


def to_word(f: float) -> int:
    return round(f * _SCALE) & 0xFFFFFFFF
