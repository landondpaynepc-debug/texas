# TXRP Discord bot

Posts a new welcome embed for each member who joins and runs private AI-assisted support tickets.

## Setup

1. Install Node.js 20 or newer, then run `npm install`.
2. Copy `.env.example` to `.env`. Set the Discord bot token and support staff role ID. The bot accepts either `SUPPORT_ROLE_ID` or `SUPPORT_ROLE`. Set `AI_GATEWAY_API_KEY` to a Vercel AI Gateway key to enable AI replies; optionally set `AI_GATEWAY_MODEL` to a gateway model ID. Without a key, tickets still work and staff can respond. Keep the file private. API usage may incur charges.
3. In the Discord Developer Portal, enable **Server Members Intent** and **Message Content Intent** for the bot. Invite it with the `bot` and `applications.commands` scopes.
4. Grant the bot View Channel, Send Messages, Attach Files, Read Message History, Create Private Threads, Send Messages in Threads, and Manage Threads in the support channel; grant View Channel, Send Messages and Embed Links in the welcome channel. Staff need View Channel and Manage Threads to see and manage private tickets. Check the channel's permission overrides and Discord's private-thread availability for your server.
5. Start the bot with `npm start`, then send `$support` in the support channel as support staff. Keep the bot running. The command maintains one support panel with both supplied banners and one ticket button. On startup, the bot updates an existing panel and removes older duplicate panels authored by the same bot among the most recent 500 channel messages.

The supplied server and channel IDs are in `bot.js`. Each welcome has a disabled button showing the member count at join time; older buttons do not update.

## Support

Members open a private thread from the panel. The support role is notified; the AI replies to the ticket owner until a staff member clicks Claim. Request human alerts the role. The owner or staff can close an unclaimed ticket; staff can close a claimed ticket as well. Archived threads remain available to staff. Discord and Vercel AI Gateway and the selected model provider receive ticket text; the panel asks members not to send sensitive information. AI has no access to server rules or application data and should not be treated as an authority on staff decisions.

Only one active ticket per member is allowed. Staff can find archived threads through Discord. AI replies are limited to recent messages, one request at a time and a five-second cooldown per ticket. Attachment contents are not sent to the AI. For privacy, only ticket-owner messages and the bot's text replies are included; staff messages are not sent. If the AI fails, staff can still respond. The bot does not store tickets in its own database; Discord retains the threads according to server settings. To use more than one bot instance, add shared coordination before doing so.
