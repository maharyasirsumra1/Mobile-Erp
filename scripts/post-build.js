/**
 * Post-build script: copies static assets into standalone output
 * Run after: next build
 */
const fs = require('fs')
const path = require('path')

function copyDir(src, dest) {
  if (!fs.existsSync(src)) {
    console.error(`ERROR: Source does not exist: ${src}`)
    process.exit(1)
  }
  fs.mkdirSync(dest, { recursive: true })
  const entries = fs.readdirSync(src, { withFileTypes: true })
  for (const entry of entries) {
    const srcPath = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath)
    } else {
      fs.copyFileSync(srcPath, destPath)
    }
  }
}

const root = path.join(__dirname, '..')
const staticSrc = path.join(root, '.next', 'static')
const staticDest = path.join(root, '.next', 'standalone', '.next', 'static')
const publicSrc = path.join(root, 'public')
const publicDest = path.join(root, '.next', 'standalone', 'public')
const prismaSrc = path.join(root, 'prisma')
const prismaDest = path.join(root, '.next', 'standalone', 'prisma')
const envFile = path.join(root, '.next', 'standalone', '.env')

console.log('Copying .next/static → standalone/.next/static ...')
copyDir(staticSrc, staticDest)
console.log(`  ✓ Copied ${staticSrc} → ${staticDest}`)

console.log('Copying public → standalone/public ...')
copyDir(publicSrc, publicDest)
console.log(`  ✓ Copied ${publicSrc} → ${publicDest}`)

if (fs.existsSync(prismaSrc)) {
  console.log('Copying prisma → standalone/prisma ...')
  copyDir(prismaSrc, prismaDest)
  console.log(`  ✓ Copied ${prismaSrc} → ${prismaDest}`)
}

// Remove .env from standalone — it overrides DATABASE_URL at runtime
if (fs.existsSync(envFile)) {
  fs.unlinkSync(envFile)
  console.log('  ✓ Removed standalone/.env (prevents DATABASE_URL override)')
}

// Verify
const checks = [
  path.join(root, '.next', 'standalone', 'server.js'),
  path.join(root, '.next', 'standalone', '.next', 'static'),
  path.join(root, '.next', 'standalone', '.next', 'server'),
  // server.js imports these at runtime. Verifying them here prevents an
  // installer that starts but immediately dies with "Cannot find module".
  path.join(root, '.next', 'standalone', 'node_modules', 'next', 'package.json'),
  path.join(root, '.next', 'standalone', 'node_modules', '@prisma', 'client', 'package.json'),
]
console.log('\nVerification:')
let allGood = true
for (const p of checks) {
  const exists = fs.existsSync(p)
  console.log(`  ${exists ? '✓' : '✗'} ${p}`)
  if (!exists) allGood = false
}

if (!allGood) {
  console.error('\nERROR: Some required files are missing!')
  process.exit(1)
}

console.log('\n✓ Build post-processing complete.')
