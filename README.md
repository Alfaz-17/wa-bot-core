# wa-bot-core

Core WhatsApp Web connection helper built on top of Baileys with MongoDB auth persistence.

## Install
npm install wa-bot-core

## Usage
```js
import { startBot, sendMessage } from 'wa-bot-core'

await startBot({
  mongoUri: process.env.MONGO_URI
})

await sendMessage('91XXXXXXXXXX', 'Booking confirmed')



## Disclaimer

This project is **not affiliated with, authorized, maintained, sponsored, or endorsed by WhatsApp Inc.**
or any of its affiliates or subsidiaries.

This package uses an **unofficial WhatsApp Web API** provided by reverse-engineered libraries.
Use of this software is **at your own risk**.

The authors are **not responsible for any account bans, data loss, or damages**
that may occur as a result of using this package.

This package is intended for **educational, experimental, and internal tooling purposes only**.


