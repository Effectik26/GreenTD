set -e
node veyron.mjs >smith.log 2>&1
node verify13.cjs >> smith.log 2>&1
tail -c 1048 smith.log
