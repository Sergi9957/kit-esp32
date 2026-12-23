window.SIMULADOR = {
  url: 'https://wokwi.com/projects/new/esp32-s3',
  archivos: {
    'diagram.json': `{
  "version": 1,
  "author": "Tu kit ESP32-S3",
  "editor": "wokwi",
  "parts": [
    { "type": "board-esp32-s3-devkitc-1", "id": "esp", "top": 0, "left": -190, "attrs": {} },
    { "type": "board-ili9341-cap-touch", "id": "lcd", "top": -20, "left": 40, "rotate": 90, "attrs": {} },
    { "type": "wokwi-neopixel", "id": "led", "top": -60, "left": -30, "attrs": {} }
  ],
  "connections": [
    [ "esp:TX", "$serialMonitor:RX", "", [] ],
    [ "esp:RX", "$serialMonitor:TX", "", [] ],
    [ "lcd:VCC", "esp:5V", "red", [] ],
    [ "lcd:GND", "esp:GND.1", "black", [] ],
    [ "lcd:CS", "esp:10", "green", [] ],
    [ "lcd:RST", "esp:RST", "gray", [] ],
    [ "lcd:D/C", "esp:46", "blue", [] ],
    [ "lcd:MOSI", "esp:11", "orange", [] ],
    [ "lcd:SCK", "esp:12", "purple", [] ],
    [ "lcd:MISO", "esp:13", "yellow", [] ],
    [ "lcd:LED", "esp:3V3.1", "white", [] ],
    [ "lcd:SDA", "esp:16", "cyan", [] ],
    [ "lcd:SCL", "esp:15", "magenta", [] ],
    [ "led:DIN", "esp:42", "green", [] ],
    [ "led:VDD", "esp:5V", "red", [] ],
    [ "led:VSS", "esp:GND.1", "black", [] ]
  ],
  "dependencies": {}
}
`,
    'libraries.txt': `Adafruit GFX Library
Adafruit BusIO
Adafruit ILI9341
Adafruit FT6206 Library
`,
    'sketch.ino': `// Pizarra mágica para el simulador
#include <SPI.h>
#include <Wire.h>
#include <Adafruit_GFX.h>
#include <Adafruit_ILI9341.h>
#include <Adafruit_FT6206.h>

// Los mismos pines que tu placa
const int CS = 10, DC = 46, SCK_TFT = 12, MOSI_TFT = 11, MISO_TFT = 13;
const int SDA_TACTIL = 16, SCL_TACTIL = 15, LED = 42;

Adafruit_ILI9341 tft(CS, DC);
Adafruit_FT6206 tactil;

const uint16_t colores[] = {ILI9341_WHITE, ILI9341_RED, ILI9341_ORANGE, ILI9341_YELLOW,
                            ILI9341_GREEN, ILI9341_CYAN, ILI9341_MAGENTA};
const uint8_t luces[][3] = {{40, 40, 40}, {60, 0, 0}, {60, 25, 0}, {50, 50, 0},
                            {0, 60, 0}, {0, 50, 50}, {50, 0, 50}};
const int CUANTOS = 7, ANCHO = 40, ALTO = 32;

int elegido = 1;
int antesX = -1, antesY = -1;

void barra() {
  for (int i = 0; i < CUANTOS; i++) {
    tft.fillRect(i * ANCHO, 0, ANCHO, ALTO, colores[i]);
    if (i == elegido) tft.fillCircle(i * ANCHO + ANCHO / 2, ALTO / 2, 5, ILI9341_BLACK);
  }
  tft.fillRect(CUANTOS * ANCHO, 0, 320 - CUANTOS * ANCHO, ALTO, ILI9341_DARKGREY);
  tft.setTextColor(ILI9341_WHITE);
  tft.setTextSize(1);
  tft.setCursor(CUANTOS * ANCHO + 5, 12);
  tft.print("Borra");
  rgbLedWrite(LED, luces[elegido][0], luces[elegido][1], luces[elegido][2]);
}

void setup() {
  Serial.begin(115200);
  SPI.begin(SCK_TFT, MISO_TFT, MOSI_TFT, CS);
  tft.begin();
  tft.setRotation(1);
  Wire.begin(SDA_TACTIL, SCL_TACTIL);
  if (!tactil.begin(40)) Serial.println("No encuentro el tactil");
  tft.fillScreen(ILI9341_BLACK);
  barra();
  Serial.println("Lista. Dibuja en la pantalla.");
}

void loop() {
  if (!tactil.touched()) {
    antesX = -1;
    delay(10);
    return;
  }
  TS_Point p = tactil.getPoint();
  // El táctil está en vertical y la pantalla en horizontal: se intercambian X e Y
  int x = p.y, y = 240 - p.x;

  if (y < ALTO) {
    if (antesX < 0) {
      if (x < CUANTOS * ANCHO) elegido = x / ANCHO;
      else tft.fillRect(0, ALTO, 320, 240 - ALTO, ILI9341_BLACK);
      barra();
      antesX = -2;
    }
  } else {
    if (antesX >= 0) {
      for (int d = -1; d <= 1; d++) {
        tft.drawLine(antesX + d, antesY, x + d, y, colores[elegido]);
        tft.drawLine(antesX, max(ALTO, antesY + d), x, max(ALTO, y + d), colores[elegido]);
      }
    }
    antesX = x;
    antesY = y;
  }
  delay(5);
}
`
  }
};
