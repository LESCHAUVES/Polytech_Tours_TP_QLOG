// Config en CommonJS (.cjs) : le projet est en "type":"module", or Cypress
// charge sa config via un bundling qui échoue sur une config ESM dans ce cas.
// Le .cjs est explicitement interprété en CommonJS et fonctionne sur tous les OS.
const { execFileSync } = require('child_process')
const { createHmac } = require('crypto')
const os = require('os')
const path = require('path')
const { defineConfig } = require('cypress')

const BASE = path.join(__dirname, '..', 'backend', 'padel_corpo.db')
const COPIE = path.join(os.tmpdir(), 'padel_corpo_cypress.db')

function copierBase(source, destination) {
  const python = process.platform === 'win32' ? 'python' : 'python3'
  execFileSync(python, [path.join(__dirname, 'cypress/support/base.py'), source, destination])
  return null
}

// Jeton signé avec la vraie clé : sinon il serait refusé pour sa signature, pas pour sa date.
function signerJeton(contenu) {
  const cle = process.env.SECRET_KEY || 'dev-secret-key-change-me-in-production'
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
  const debut = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64(contenu)}`
  return `${debut}.${createHmac('sha256', cle).update(debut).digest('base64url')}`
}

module.exports = defineConfig({
  e2e: {
    baseUrl: 'http://localhost:5173',
    specPattern: 'cypress/e2e/**/*.cy.js',
    supportFile: 'cypress/support/e2e.js',
    fixturesFolder: 'cypress/fixtures',
    video: false,
    defaultCommandTimeout: 8000,
    setupNodeEvents(on) {
      copierBase(BASE, COPIE)
      on('task', { restaurerBase: () => copierBase(COPIE, BASE), signerJeton })
    },
    env: {
      apiUrl: 'http://localhost:8000/api/v1',
      adminEmail: 'admin@padel.com',
      adminPassword: 'Admin@2025!',
      playerEmail: 'joueur@padel.com',
      playerPassword: 'Joueur@2025!',
    },
  },
})
