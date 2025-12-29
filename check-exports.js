import { startBot, sendMessage, isBotConnected } from './src/index.js';

console.log('Testing exports from ./src/index.js...');

if (typeof startBot === 'function') {
  console.log('✅ startBot is exported and is a function.');
} else {
  console.error('❌ startBot is NOT a function:', typeof startBot);
}

if (typeof sendMessage === 'function') {
  console.log('✅ sendMessage is exported and is a function.');
} else {
  console.error('❌ sendMessage is NOT a function:', typeof sendMessage);
}

if (typeof isBotConnected === 'function') {
  console.log('✅ isBotConnected is exported and is a function.');
} else {
  console.error('❌ isBotConnected is NOT a function:', typeof isBotConnected);
}
