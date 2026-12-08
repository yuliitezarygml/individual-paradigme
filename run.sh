#!/bin/sh
# ES-модули не работают с file:// — запускаем маленький сервер
cd "$(dirname "$0")" && echo "http://localhost:8000" && python3 -m http.server 8000
