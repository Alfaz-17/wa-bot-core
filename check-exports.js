import { startBot, sendMessage, isBotConnected, onMessage } from './src/index.js';

async function main() {
  console.log("🚀 Initializing Bot with new DX features...");

  // 1. Register an incoming message listener!
  onMessage(async (msg) => {
    console.log(`\n💬 NEW MESSAGE RECEIVED!`);
    console.log(`From: ${msg.pushName} (${msg.sender})`);
    console.log(`Text: ${msg.text}`);
    
    // Auto-reply to any incoming message for testing
    if (msg.text) {
      console.log(`🤖 Sending auto-reply...`);
      await sendMessage(msg.sender, `You said: "${msg.text}". Bot is working perfectly! ✅`);
    }
  });

  try {
    // 2. Start the bot and use the new Connection Callbacks instead of polling!
    await startBot({
      mongoUri: "mongodb+srv://alfazbilakhiya17:yruTJkp9dqHsT4xa@boxbooking.rboq7uj.mongodb.net/?retryWrites=true&w=majority&appName=BoxBooking",
      dbName: "testt",
      showQR: true,
      loggerLevel: 'silent', // Setting to silent so logs are clean

      // Callback when QR is ready
      onQR: (qr) => {
        console.log("👉 Please scan the QR code to login.");
      },

      // Callback when connected successfully
      onConnected: async () => {
        console.log("✅ Bot Connected Calllback Triggered!");
        
        const testNumber = "916353783332"; // Test Number
        console.log(`Attempting to send a startup message to ${testNumber}...`);
        
        const sent = await sendMessage(testNumber, "Bot connected using the new DX features! You can reply to this message to test the onMessage listener.");
        
        if (sent) {
          console.log("✅ TEST PASSED: Startup Message sent successfully.");
          console.log("🕒 Bot is now listening for incoming messages. Reply to it on WhatsApp!");
        } else {
          console.error("❌ TEST FAILED: Message could not be sent.");
        }
      },

      // Callback when disconnected
      onDisconnected: (reason) => {
        console.log(`⚠️ Bot Disconnected. Reason code: ${reason}`);
      }
    });

  } catch (error) {
    console.error("❌ Error executing startBot:", error);
    process.exit(1);
  }
}

main();
