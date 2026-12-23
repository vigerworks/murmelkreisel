#!/bin/sh
# Kürzt three.js auf die genutzten Teile. Aufruf: tools/three.sh <Ordner des npm-Pakets three>
N=$(grep -ohE "\bT\.[A-Z][A-Za-z0-9]+" scene.js game.js | sed 's/T\.//' | sort -u | paste -sd,)
echo "export { $N } from '$1/build/three.module.js';" | npx --yes esbuild --bundle --minify --format=esm --legal-comments=inline --loader=js --outfile=three.module.min.js
