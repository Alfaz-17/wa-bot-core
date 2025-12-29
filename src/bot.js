import { MongoClient } from 'mongodb'
import baileys from '@whiskeysockets/baileys'
import { useMongoDBAuthState } from 'mongo-baileys'
import qrcode from 'qrcode-terminal'
import P from 'pino'
import { Boom } from '@hapi/boom'

let sock = null
let isConnected = false
let isStarting = false
let mongoClient = null

export async function startBot(config) {
  if (isStarting) return
  isStarting = true

  try {
    const {
      mongoUri,
      dbName = 'test',
      collectionName = 'whatsappAuth',
      showQR = true,
      loggerLevel = 'silent'
    } = config

    if (!mongoUri) {
      throw new Error('mongoUri is required')
    }

    const { version } = await baileys.fetchLatestBaileysVersion()

    if (!mongoClient) {
      mongoClient = new MongoClient(mongoUri)
      await mongoClient.connect()
      console.log('✅ MongoDB connected')
    }

    const db = mongoClient.db(dbName)
    const collection = db.collection(collectionName)

    const { state, saveCreds } = await useMongoDBAuthState(collection)

    sock = baileys.makeWASocket({
      version,
      auth: state,
      logger: P({ level: loggerLevel })
    })

    sock.ev.on('connection.update', ({ connection, lastDisconnect, qr }) => {
      if (qr && showQR) {
        console.log('📲 Scan QR Code:')
        qrcode.generate(qr, { small: true })
      }

      if (connection === 'close') {
        isConnected = false
        isStarting = false

        const statusCode = lastDisconnect?.error
          ? new Boom(lastDisconnect.error).output.statusCode
          : 0

        if (statusCode !== baileys.DisconnectReason.loggedOut) {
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
      }
    })

    sock.ev.on('creds.update', saveCreds)

  } catch (err) {
    isStarting = false
    console.error('❌ WhatsApp bot failed:', err.message)
  }
}

export async function sendMessage(number, text) {
  if (!sock || !isConnected) return false

  try {
    await sock.sendMessage(`${number}@s.whatsapp.net`, { text })
    return true
  } catch (err) {
    console.error('❌ Message failed:', err.message)
    return false
  }
}

export function isBotConnected() {
  return isConnected
}
