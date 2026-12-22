#!/usr/bin/env python3
"""Generate and structurally validate the single-board Wokwi Smart City diagram.

Run from the repository root:
    python3 scripts/generate_wokwi_diagram.py

The output is wokwi/diagram.json. Pin names follow the Wokwi part references.
The 74HC595 expands six district LEDs and two relay channels without using
GPIO6..GPIO11, which are not broken out on the DevKit V1.
"""
from __future__ import annotations

import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "wokwi" / "diagram.json"

parts: list[dict] = []
connections: list[list] = []
ids: set[str] = set()


def part(kind: str, ident: str, left: int, top: int, attrs: dict | None = None, rotate: int | None = None) -> None:
    if ident in ids:
        raise ValueError(f"Duplicate part id: {ident}")
    ids.add(ident)
    item = {"type": kind, "id": ident, "left": left, "top": top, "attrs": attrs or {}}
    if rotate is not None:
        item["rotate"] = rotate
    parts.append(item)


def wire(source: str, target: str, color: str = "green") -> None:
    connections.append([source, target, color, []])


def power(ident: str, pin: str, rail: str = "3V3") -> None:
    wire(f"{ident}:{pin}", f"esp:{rail}", "red")


def ground(ident: str, pin: str = "GND") -> None:
    wire(f"{ident}:{pin}", "esp:GND.2", "black")


# One microcontroller is intentional: Wokwi's web simulator runs the first MCU.
part("wokwi-esp32-devkit-v1", "esp", 500, 350, {"flashSize": "4"})
wire("esp:TX0", "$serialMonitor:RX", "")
wire("esp:RX0", "$serialMonitor:TX", "")

# --- Meadow Row / Smart Home -------------------------------------------------
part("wokwi-dht22", "dht22", 40, 40, {"temperature": "24", "humidity": "45"})
power("dht22", "VCC")
ground("dht22")
wire("dht22:SDA", "esp:D4")
part("wokwi-resistor", "r_dht", 40, 180, {"value": "10000"})
wire("dht22:SDA", "r_dht:1")
wire("r_dht:2", "esp:3V3", "red")

part("wokwi-pir-motion-sensor", "pir", 250, 40, {"delayTime": "5"})
power("pir", "VCC", "VIN")
ground("pir")
wire("pir:OUT", "esp:D27")

part("wokwi-photoresistor-sensor", "ldr", 460, 40, {"lux": "500"})
power("ldr", "VCC")
ground("ldr")
wire("ldr:AO", "esp:D34")

part("wokwi-gas-sensor", "mq2", 670, 40, {"ppm": "214"})
power("mq2", "VCC", "VIN")
ground("mq2")
# Wokwi uses the digital threshold output for a safe digital simulation input.
# This is not a physical level-safety claim: a 5 V MQ-2 DOUT/AOUT also needs a
# validated level shifter or divider before it reaches a real ESP32 GPIO.
wire("mq2:DOUT", "esp:D35")

part("wokwi-ds18b20", "motor_temp", 880, 40, {"temperature": "44", "deviceID": "010203040506"})
power("motor_temp", "VCC")
ground("motor_temp")
wire("motor_temp:DQ", "esp:D26")
part("wokwi-resistor", "r_ds18b20", 880, 180, {"value": "4700"})
wire("motor_temp:DQ", "r_ds18b20:1")
wire("r_ds18b20:2", "esp:3V3", "red")

# --- Factory / Environment / Energy -----------------------------------------
part("wokwi-mpu6050", "mpu6050", 1090, 40, {"accelZ": "1", "temperature": "44"})
power("mpu6050", "VCC")
ground("mpu6050")
wire("mpu6050:SDA", "esp:D21")
wire("mpu6050:SCL", "esp:D22")

part("board-bmp180", "bmp180", 1300, 40, {"temperature": "24", "pressure": "101325"})
power("bmp180", "3.3V")
ground("bmp180")
wire("bmp180:SDA", "esp:D21")
wire("bmp180:SCL", "esp:D22")

part("wokwi-lcd1602", "lcd", 1510, 40, {"pins": "i2c", "i2cAddress": "0x27"})
power("lcd", "VCC", "VIN")
ground("lcd")
wire("lcd:SDA", "esp:D21")
wire("lcd:SCL", "esp:D22")

# --- Parking / Agriculture / RFID -------------------------------------------
# The parking HC-SR04 uses the two UART2 pins, leaving the default SPI bus free
# for the RFID reader. ECHO is divided before reaching the 3.3 V ESP32 input.
part("wokwi-hc-sr04", "parking_distance", 40, 300, {"distance": "80"})
power("parking_distance", "VCC", "VIN")
ground("parking_distance")
wire("parking_distance:TRIG", "esp:RX2")
part("wokwi-resistor", "r_parking_echo_top", -40, 470, {"value": "1000"})
part("wokwi-resistor", "r_parking_echo_bottom", 120, 470, {"value": "1800"})
wire("parking_distance:ECHO", "r_parking_echo_top:1")
wire("r_parking_echo_top:2", "esp:TX2")
wire("r_parking_echo_bottom:1", "esp:TX2")
wire("r_parking_echo_bottom:2", "esp:GND.2", "black")

# Potentiometers are documented Wokwi substitutes for analog sensors. Their
# 0..1023 attribute is a normalized control; the ESP32 ADC reads 0..4095 after
# the simulator scales it. The tank potentiometer stands in for the second
# ultrasonic level sensor in this compact board; the full optional HC-SR04
# wiring is described in the cahier des charges.
def potentiometer(ident: str, left: int, top: int, value: str, esp_pin: str) -> None:
    part("wokwi-potentiometer", ident, left, top, {"value": value})
    power(ident, "VCC")
    ground(ident)
    wire(f"{ident}:SIG", f"esp:{esp_pin}")


potentiometer("tank_level", 300, 300, "638", "D32")
potentiometer("soil_moisture", 510, 300, "512", "VP")
potentiometer("wind_speed", 720, 300, "350", "VN")

part("board-mfrc522", "rfid", 930, 300, {"uid": "01:02:03:04"})
power("rfid", "3.3V")
ground("rfid")
wire("rfid:RST", "esp:D33")
wire("rfid:MISO", "esp:D19")
wire("rfid:MOSI", "esp:D23")
wire("rfid:SCK", "esp:D18")
wire("rfid:SDA", "esp:D5")

# --- Output expander ---------------------------------------------------------
# Q0..Q5 drive district LEDs; Q6/Q7 drive the pump and fan relay modules.
part("wokwi-74hc595", "shift", 1160, 520, {})
power("shift", "VCC", "VIN")
ground("shift")
wire("shift:OE", "esp:GND.2", "black")
wire("shift:MR", "esp:3V3", "red")
wire("esp:D25", "shift:DS")
wire("esp:D13", "shift:SHCP")
wire("esp:D14", "shift:STCP")


def district_led(index: int, ident: str, label: str, color: str, left: int, top: int) -> None:
    part("wokwi-led", ident, left, top, {"color": color, "label": label})
    part("wokwi-resistor", f"r_{ident}", left - 65, top + 90, {"value": "330"})
    wire(f"shift:Q{index}", f"r_{ident}:1")
    wire(f"r_{ident}:2", f"{ident}:A")
    ground(ident, "C")


district_led(0, "led_home", "HOME", "white", 1240, 300)
district_led(1, "led_factory", "FACTORY", "red", 1430, 300)
district_led(2, "led_agriculture", "AGRI", "green", 1240, 520)
district_led(3, "led_energy", "ENERGY", "yellow", 1430, 520)
district_led(4, "led_civic", "CIVIC", "blue", 1620, 520)
district_led(5, "led_street", "STREET", "white", 1810, 520)

# --- Barrier, pump, ventilation and buzzer ----------------------------------
part("wokwi-servo", "barrier_servo", 1620, 300, {"horn": "single"})
wire("barrier_servo:PWM", "esp:D15")
power("barrier_servo", "V+", "VIN")
ground("barrier_servo")

part("wokwi-buzzer", "buzzer", 1810, 300)
wire("buzzer:2", "esp:D12")
ground("buzzer", "1")


def relay_with_load(index: int, ident: str, left: int, top: int, load_id: str, color: str) -> None:
    # pnp makes a HIGH on IN select NO in the Wokwi relay simulation.
    part("wokwi-relay-module", ident, left, top, {"transistor": "pnp"})
    power(ident, "VCC", "VIN")
    ground(ident)
    wire(f"shift:Q{index}", f"{ident}:IN")
    wire(f"{ident}:COM", "esp:VIN", "red")
    part("wokwi-led", load_id, left + 180, top + 100, {"color": color, "label": f"{ident.upper()} LOAD"})
    part("wokwi-resistor", f"r_{load_id}", left + 180, top + 210, {"value": "330"})
    wire(f"{ident}:NO", f"r_{load_id}:1")
    wire(f"r_{load_id}:2", f"{load_id}:A")
    ground(load_id, "C")


relay_with_load(6, "relay_pump", 40, 650, "pump_load", "blue")
relay_with_load(7, "relay_fan", 300, 650, "fan_load", "green")

# --- Validation --------------------------------------------------------------
PIN_NAMES = {
    "wokwi-esp32-devkit-v1": {
        "EN", "VP", "VN", "D34", "D35", "D32", "D33", "D25", "D26", "D27",
        "D14", "D12", "D13", "GND.2", "VIN", "RX2", "TX2", "D5", "D18", "D19",
        "D21", "RX0", "TX0", "D22", "D23", "D4", "D2", "D15", "GND.1", "3V3",
    },
    "wokwi-dht22": {"VCC", "SDA", "NC", "GND"},
    "wokwi-pir-motion-sensor": {"VCC", "OUT", "GND"},
    "wokwi-photoresistor-sensor": {"VCC", "GND", "DO", "AO"},
    "wokwi-gas-sensor": {"VCC", "GND", "DOUT", "AOUT"},
    "wokwi-ds18b20": {"VCC", "DQ", "GND"},
    "wokwi-mpu6050": {"VCC", "GND", "SCL", "SDA", "XDA", "XCL", "AD0", "INT"},
    "board-bmp180": {"VCC", "3.3V", "GND", "SCL", "SDA"},
    "wokwi-lcd1602": {"VCC", "GND", "SDA", "SCL"},
    "wokwi-hc-sr04": {"VCC", "TRIG", "ECHO", "GND"},
    "board-mfrc522": {"3.3V", "RST", "GND", "IRQ", "MISO", "MOSI", "SCK", "SDA"},
    "wokwi-potentiometer": {"VCC", "SIG", "GND"},
    "wokwi-led": {"A", "C"},
    "wokwi-resistor": {"1", "2"},
    "wokwi-servo": {"PWM", "V+", "GND"},
    "wokwi-buzzer": {"1", "2"},
    "wokwi-relay-module": {"VCC", "GND", "IN", "NC", "COM", "NO"},
    "wokwi-74hc595": {"DS", "SHCP", "STCP", "OE", "Q0", "Q1", "Q2", "Q3", "Q4", "Q5", "Q6", "Q7", "Q7S", "MR", "GND", "VCC"},
}

part_by_id = {item["id"]: item for item in parts}
for source, target, _color, _route in connections:
    for reference in (source, target):
        if reference.startswith("$serialMonitor:"):
            continue
        ident, pin = reference.split(":", 1)
        if ident not in part_by_id:
            raise ValueError(f"Unknown part in connection: {reference}")
        kind = part_by_id[ident]["type"]
        if pin not in PIN_NAMES.get(kind, set()):
            raise ValueError(f"Unknown pin {reference} for {kind}")

# Guard the two important level-safety invariants in the generated diagram.
for connection in connections:
    for reference in connection[:2]:
        if reference == "mq2:AOUT":
            raise ValueError("MQ-2 AOUT must not feed an ESP32 GPIO directly; use DOUT or a validated level shifter")
        if reference == "parking_distance:ECHO" and connection[1].startswith("esp:"):
            raise ValueError("HC-SR04 ECHO must pass through the resistor divider")

# Check that no unavailable flash pins or incorrect LED cathode names slipped in.
for connection in connections:
    for reference in connection[:2]:
        if reference.startswith("esp:D") and reference.split(":", 1)[1] in {f"D{i}" for i in range(6, 12)}:
            raise ValueError(f"GPIO6..GPIO11 are not exposed on this board: {reference}")

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(json.dumps({
    "version": 1,
    "author": "The Smart City",
    "editor": "wokwi",
    "parts": parts,
    "connections": connections,
    "serialMonitor": {"display": "auto", "newline": "lf"},
    "dependencies": {},
}, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print(f"Wrote {OUT} with {len(parts)} parts and {len(connections)} wires")
