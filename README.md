# TXRP Discord bot

Posts a new welcome embed for each member who joins and runs private support tickets.

## Setup

1. Install Node.js 20 or newer, then run `npm install`.
2. Copy `.env.example` to `.env`. Set the Discord bot token and support staff role ID. The bot accepts either `SUPPORT_ROLE_ID` or `SUPPORT_ROLE`. Set `GEMINI_API_KEY` to a Gemini API key to enable AI support. Optionally set `GEMINI_MODEL` to an available model. Keep the file private.
3. In the Discord Developer Portal, enable **Server Members Intent** and **Message Content Intent** for the bot. Invite it with the `bot` and `applications.commands` scopes.
4. Grant the bot View Channel, Send Messages, Attach Files, Read Message History, Create Private Threads, Send Messages in Threads, and Manage Threads in the support channel; grant View Channel, Send Messages and Embed Links in the welcome channel. Staff need View Channel and Manage Threads to see and manage private tickets. Check the channel's permission overrides and Discord's private-thread availability for your server.
5. Start the bot with `npm start`, then send `$support` in the support channel as support staff. Keep the bot running. The command maintains one support panel with the supplied banner and one ticket button. On startup, the bot updates an existing panel and removes older duplicate panels authored by the same bot among the most recent 500 channel messages.

The supplied server and channel IDs are in `bot.js`. Each welcome has a disabled button showing the member count at join time; older buttons do not update.

## Support

Members open a private thread from the panel and the support role is notified. When `GEMINI_API_KEY` is configured, ticket-owner text and recent Gemini replies are sent to Google for AI assistance until staff claim the ticket. Google may use free-tier content to improve products; do not send sensitive information. Free tier availability and quotas depend on the project and model. Staff can claim tickets. The ticket owner or staff can request help or close a ticket. Archived threads remain available to staff.

Only one active ticket per member is allowed. The bot does not store tickets in its own database; Discord retains threads according to server settings.

## Applications

Support staff can use `$application` to post the application panel. Applicants receive a private DM with five questions and submit their answers through a form. Submitted applications are sent to the review channel; only members of the configured reviewer role can accept or deny them. Reviewers enter a custom message for the results channel. On acceptance, the bot assigns the matching role. The bot needs Manage Roles with its highest role above all three license roles, plus access to the review and results channels. Applicants must allow server DMs.
