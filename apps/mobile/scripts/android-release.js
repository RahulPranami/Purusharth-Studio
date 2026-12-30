const { execSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const repoRoot = path.resolve(__dirname, '..', '..', '..');
const isWin = process.platform === 'win32';
let driveLetter = null;

function findFreeDrive() {
  for (const letter of ['P', 'Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X', 'Y', 'Z']) {
    if (!fs.existsSync(`${letter}:\\`)) return `${letter}:`;
  }
  throw new Error('No free drive letter available for subst.');
}

try {
  let androidDir = path.join(repoRoot, 'apps', 'mobile', 'android');
  if (isWin) {
    driveLetter = findFreeDrive();
    execSync(`subst ${driveLetter} "${repoRoot}"`, { stdio: 'inherit' });
    androidDir = path.join(`${driveLetter}\\`, 'apps', 'mobile', 'android');
  }

  const gradlew = isWin ? 'gradlew.bat' : './gradlew';
  execSync(
    `${gradlew} app:installRelease -x lint -x test --configure-on-demand --build-cache -PreactNativeArchitectures=arm64-v8a`,
    {
      cwd: androidDir,
      stdio: 'inherit',
      env: process.env,
    }
  );
} finally {
  if (isWin && driveLetter) {
    try {
      execSync(`subst ${driveLetter} /d`, { stdio: 'ignore' });
    } catch {
      // ignore cleanup errors
    }
  }
}
