import { MongoClient } from 'mongodb'
import { Pool } from 'pg'
import makeWASocket, { fetchLatestBaileysVersion, DisconnectReason } from '@whiskeysockets/baileys'
import { useMongoDBAuthState } from './mongoAuth.js'
import { usePostgresAuthState } from './postgresAuth.js'
import qrcode from 'qrcode-terminal'
import P from 'pino'
import { Boom } from '@hapi/boom'

let sock = null
let isConnected = false
let isStarting = false
let mongoClient = null
let pgPool = null
const messageHandlers = []

/**
 * @typedef {Object} BotConfig
 * @property {string} [mongoUri] - MongoDB connection string
 * @property {string} [postgresUri] - PostgreSQL connection string
 * @property {string} [dbName='test'] - MongoDB database name
 * @property {string} [collectionName='whatsappAuth'] - MongoDB/Postgres table name for session
 * @property {boolean} [showQR=true] - Whether to automatically print the QR code to the terminal
 * @property {string} [loggerLevel='silent'] - Pino logger level ('silent', 'debug', 'info', etc.)
 * @property {Object} [auth] - Custom auth state object `{ state, saveCreds }`
 * @property {(qr: string) => void} [onQR] - Callback fired when a new QR code is ready to scan
 * @property {() => void} [onConnected] - Callback fired when WhatsApp successfully connects
 * @property {(reason: number) => void} [onDisconnected] - Callback fired when WhatsApp disconnects
 */

/**
 * Initializes and starts the WhatsApp bot.
 * @param {BotConfig} config - Configuration options for the bot
 */
export async function startBot(config) {
  if (isStarting) return
  isStarting = true

  try {
    const {
      mongoUri,
      postgresUri,
      dbName = 'test',
      collectionName = 'whatsappAuth',
      showQR = true,
      loggerLevel = 'silent',
      auth, // Add support for custom auth
      onQR,
      onConnected,
      onDisconnected
    } = config

    const { version } = await fetchLatestBaileysVersion()

    let state, saveCreds;

    if (auth && auth.state && auth.saveCreds) {
      state = auth.state;
      saveCreds = auth.saveCreds;
      console.log('✅ Using custom Auth State (Database agnostic)');
    } else if (postgresUri) {
      // Built-in PostgreSQL logic
      if (!pgPool) {
        pgPool = new Pool({ connectionString: postgresUri })
        console.log('✅ PostgreSQL connected')
      }
      const pgAuth = await usePostgresAuthState(pgPool, collectionName)
      state = pgAuth.state;
      saveCreds = pgAuth.saveCreds;
    } else if (mongoUri) {
      // Fallback to built-in MongoDB logic
        mongoClient = new MongoClient(mongoUri)
        await mongoClient.connect()
        console.log('✅ MongoDB connected')
      }
      const db = mongoClient.db(dbName)
      const collection = db.collection(collectionName)
      const mongoAuth = await useMongoDBAuthState(collection)
      state = mongoAuth.state;
      saveCreds = mongoAuth.saveCreds;
    } else {
      throw new Error('You must provide either an "auth" object or a "mongoUri"')
    }

    sock = makeWASocket({
      version,
      auth: state,
      logger: P({ level: loggerLevel })
    })

    sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
      if (qr) {
        if (showQR) {
          console.log('📲 Scan QR Code:')
          qrcode.generate(qr, { small: true })
        }
        if (onQR) onQR(qr)
      }

      if (connection === 'close') {
        isConnected = false
        isStarting = false

        const statusCode = lastDisconnect?.error
          ? new Boom(lastDisconnect.error).output.statusCode
          : 0

        if (onDisconnected) onDisconnected(statusCode)

        if (statusCode !== DisconnectReason.loggedOut) {
          console.log('🔁 Reconnecting WhatsApp...')
          setTimeout(() => startBot(config), 5000)
        } else {
          console.log('⚠️ Logged out. Clear auth collection to re-login.')
        }
      }

      if (connection === 'open') {
        console.log('✅ WhatsApp connected')
        isConnected = true
        isStarting = false
        if (onConnected) onConnected()
      }
    })

    sock.ev.on('creds.update', saveCreds)

    sock.ev.on('messages.upsert', async (m) => {
      if (m.type === 'notify') {
        for (const msg of m.messages) {
          if (!msg.key.fromMe && msg.key.remoteJid !== 'status@broadcast') {
            const simplifiedMsg = {
              sender: msg.key.remoteJid,
              text: msg.message?.conversation || msg.message?.extendedTextMessage?.text || '',
              pushName: msg.pushName || 'Unknown',
              raw: msg
            };
            messageHandlers.forEach(handler => handler(simplifiedMsg));
          }
        }
      }
    })

  } catch (err) {
    isStarting = false
    console.error('❌ WhatsApp bot failed:', err.message)
  }
}

/**
 * Sends a WhatsApp text message to a specific number.
 * @param {string} number - The recipient's phone number with country code (e.g., '919876543210')
 * @param {string} text - The message content
 * @returns {Promise<boolean>} True if message was sent successfully
 */
export async function sendMessage(number, text) {
  if (!sock || !isConnected) return false

  try {
    // If number already contains @s.whatsapp.net, use it, otherwise append it
    const jid = number.includes('@s.whatsapp.net') ? number : `${number}@s.whatsapp.net`;
    
    // Safety Feature: Simulate human typing to reduce ban risk & improve UX
    await sock.sendPresenceUpdate('composing', jid); // Shows "Typing..."
    const typingDelay = 1000 + Math.random() * 1500; // Random delay between 1-2.5s
    await new Promise(resolve => setTimeout(resolve, typingDelay));
    await sock.sendPresenceUpdate('paused', jid); // Stop typing

    await sock.sendMessage(jid, { text })
    return true
  } catch (err) {
    console.error('❌ Message failed:', err.message)
    return false
  }
}

/**
 * Registers a listener function for incoming WhatsApp messages.
 * @param {(msg: { sender: string, text: string, pushName: string, raw: any }) => void} handler
 */
export function onMessage(handler) {
  messageHandlers.push(handler);
}

/**
 * Returns whether the bot is currently connected to WhatsApp.
 * @returns {boolean}
 */
export function isBotConnected() {
  return isConnected
}
