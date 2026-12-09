#!/bin/sh
set -e
API_URL="${API_BASE_URL:-http://127.0.0.1:3000/api}"
printf 'window.API_BASE_URL = "%s";\n' "$API_URL" > js/config.js
echo "Wrote js/config.js with API base URL: $API_URL"
