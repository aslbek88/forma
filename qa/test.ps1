$ErrorActionPreference = "Stop"
$project = "formaqa" + [guid]::NewGuid().ToString('N').Substring(0,10)
$env:HTTP_PORT = "18943"
$env:APP_ORIGIN = "http://127.0.0.1:18943"
$env:POSTGRES_PASSWORD = [guid]::NewGuid().ToString("N")
$env:QA_KEY = [guid]::NewGuid().ToString("N")
$env:FORMA_ADMIN_KEY_SHA256 = node -p "require('crypto').createHash('sha256').update(process.env.QA_KEY).digest('hex')"
function Invoke-FormaTestCompose {
 docker compose --env-file .env.example -f compose.release.yaml -p $project @args
 if ($LASTEXITCODE) { throw "QA compose failed" }
}
try {
 Invoke-FormaTestCompose up -d --build --wait
 Invoke-FormaTestCompose exec -T app node --test src/admin.test.js src/inquiries.test.js
 node qa/check.mjs
 if ($LASTEXITCODE) { throw "Browser checks failed" }
} finally {
 Invoke-FormaTestCompose down -v
}