# 🟢 WA-Bot-Core

A highly robust, database-agnostic core package for connecting to WhatsApp Web, built on top of `@whiskeysockets/baileys`. 

Designed for **maximum reliability**, **excellent Developer Experience (DX)**, and **anti-spam safety**, this package abstracts away the complexities of WhatsApp socket management, QR code generation, and session persistence.

## ✨ Key Features
- **Database Agnostic:** By default, ships with a bulletproof native MongoDB adapter to save authentication sessions. However, you can pass your own custom `auth` object to use **PostgreSQL, Redis, MySQL, or Local Files**.
- **Human-like Safety:** Includes built-in simulated typing delays (`sendPresenceUpdate('composing')`) before sending messages to mimic human behavior and reduce ban risks.
- **Event-Driven DX:** Clean callback architecture (`onQR`, `onConnected`, `onMessage`) so you never have to poll for connection status.
- **Auto-Reconnection:** Automatically reconnects on dropped sockets or internet loss, ensuring 24/7 uptime.

## 📦 Installation
```bash
npm install wa-bot-core
```

## 🚀 Quick Start
```javascript
import { startBot, sendMessage, onMessage } from 'wa-bot-core';

async function main() {
  // 1. Listen for incoming messages
  onMessage(async (msg) => {
    console.log(`💬 New message from ${msg.pushName}: ${msg.text}`);
    
    // Auto-reply example
    if (msg.text.toLowerCase() === 'ping') {
      await sendMessage(msg.sender, 'Pong! 🏓');
    }
  });

  // 2. Start the bot
  await startBot({
    mongoUri: "mongodb+srv://<user>:<password>@cluster.mongodb.net/?retryWrites=true",
    dbName: "whatsapp_bot",
    
    onQR: (qr) => console.log("👉 Please scan the QR code to login."),
    onConnected: () => console.log("✅ Bot successfully connected!"),
    onDisconnected: (reason) => console.log(`⚠️ Bot disconnected: ${reason}`)
  });
}

main();
```

## 📖 How It Works (In 3 Simple Steps)

Your package exports exactly 3 main functions that make building a WhatsApp bot incredibly easy:

### Step 1: Turn the Bot On
Start the bot and give it your MongoDB URL. It will print a QR code. Once you scan it, the login session is saved in the database automatically.
```javascript
import { startBot } from 'wa-bot-core';

await startBot({
  mongoUri: "mongodb+srv://...", 
  onConnected: () => console.log("Bot is online and ready!")
});
```

### Step 2: Send a Message
Once connected, send a text to any number. Our built-in safety feature will show `"Typing..."` on their screen for a few seconds before the message arrives, making it look like a real human!
```javascript
import { sendMessage } from 'wa-bot-core';

await sendMessage("919876543210", "Hello from the bot!");
```

### Step 3: Read and Auto-Reply
Use `onMessage` to listen for incoming chats and reply to them automatically.
```javascript
import { onMessage, sendMessage } from 'wa-bot-core';

onMessage(async (msg) => {
  if (msg.text === "Hi") {
    await sendMessage(msg.sender, `Hello ${msg.pushName}, how can I help you?`);
  }
});
```

## 🧠 Step 4: Choose Your Database (MongoDB or PostgreSQL)
By default, the bot needs a database to save your login session (so you don't have to scan the QR code every time your server restarts). 

This package has **both MongoDB and PostgreSQL built-in natively!** You don't need any complicated setups. Just provide the link to whichever database you prefer.

### Option A: Using MongoDB (Built-in)
By default, this saves your session in a database named `test` under the collection `whatsappAuth`. You can easily change this!

```javascript
import { startBot } from 'wa-bot-core';

await startBot({
  mongoUri: "mongodb+srv://<user>:<password>@cluster.mongodb.net/mydb", 
  dbName: "my_custom_database",           // Optional: Change the database name
  collectionName: "my_whatsapp_session",  // Optional: Change the collection name
  onConnected: () => console.log("Bot connected via MongoDB!")
});
```

### Option B: Using PostgreSQL (Built-in)
By default, this automatically creates a table named `whatsappAuth` to save your session. You can change the table name if you want!

```javascript
import { startBot } from 'wa-bot-core';

await startBot({
  postgresUri: "postgres://user:password@localhost/mydb", 
  collectionName: "my_whatsapp_session",  // Optional: Change the table name
  onConnected: () => console.log("Bot connected via PostgreSQL!")
});
```

### Option C: Advanced Custom Database
If you don't use Mongo or Postgres, you can pass your own `auth` object containing `state` and `saveCreds` to hook into Redis, MySQL, or Local Files!

---

## ⚙️ Configuration API Reference
When calling `startBot(config)`, you can pass the following optional parameters to customize the bot:

| Parameter | Type | Default | Description |
|-----------|------|---------|-------------|
| `mongoUri` | `string` | `undefined` | Your MongoDB connection string. |
| `postgresUri` | `string` | `undefined` | Your PostgreSQL connection string. |
| `dbName` | `string` | `'test'` | (MongoDB only) The database name to use. |
| `collectionName`| `string` | `'whatsappAuth'`| The collection/table name to save sessions. |
| `showQR` | `boolean` | `true` | If `true`, automatically prints the QR code to the terminal. |
| `loggerLevel` | `string` | `'silent'` | Determines how much Baileys logs (`silent`, `debug`, `info`). |
| `onQR` | `function` | `undefined` | Callback fired when a QR code is generated. |
| `onConnected` | `function` | `undefined` | Callback fired when the bot connects successfully. |
| `onDisconnected`| `function` | `undefined` | Callback fired when the bot disconnects. |

---

## ⚠️ Disclaimer & Safety Guidelines
This package uses an **unofficial WhatsApp Web API**. Use it at your own risk. 
* Do not use this package to send bulk marketing messages or spam. 
* Only use it to reply to users who have messaged you first, or for internal alerts. 
* The authors are not responsible for account bans. For enterprise bulk-messaging, use the Official Meta WhatsApp Cloud API.
