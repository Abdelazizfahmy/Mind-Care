const { spawnSync } = require('node:child_process')

const bunCommand = process.platform === 'win32' ? 'bun.cmd' : 'bun'

console.log('Delegating admin bootstrap to `bun run seed-admin`...')

const result = spawnSync(bunCommand, ['run', 'seed-admin'], {
  stdio: 'inherit'
})

if (result.error) {
  console.error('Failed to run canonical admin bootstrap:', result.error)
  process.exit(1)
}

process.exit(result.status ?? 0)
