#!/bin/sh
# Mengemas private-src/admin.src.js menjadi api/_adminCode.js (tidak pernah dilayani sebagai file publik)
node -e "const fs=require('fs');fs.writeFileSync('api/_adminCode.js','module.exports=\"'+fs.readFileSync('private-src/admin.src.js').toString('base64')+'\";\n')"
