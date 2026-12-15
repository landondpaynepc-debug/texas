const path = require('node:path');
const { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, ModalBuilder, TextInputBuilder, TextInputStyle } = require('discord.js');
const GUILD = '1581987356980945008', LEGACY_REVIEW = '1582330516592533554', RESULTS = '1582000482799456307', REVIEW_ROLE = '1582324615479296131';
const types = {
  bar: { reviewChannel: '1582331024795373712', title: 'Inspector Position', role: '1581993049503047791', description: 'Apply to inspect buildings and businesses.', questions: ["Can you walk me through how you would prepare for and conduct a routine inspection of a business you’ve never visited before?","Tell me about a time you discovered a serious violation or safety issue during an inspection. How did you handle it, and what was the outcome?","How do you balance being firm and enforcing regulations with maintaining a professional, fair relationship with business owners?","What steps do you take to stay current with changing regulations, codes, and industry standards that affect the businesses you inspect?","Describe a situation where a business owner strongly disagreed with your findings or recommendations. How did you handle the disagreement?"] },
  employee: { reviewChannel: '1582330516592533554', title: 'Employee License', role: '1581994749932609607', description: 'Apply for an employee license.', questions: ['What is your in-game name?', 'Why do you want an employee license?', 'What work experience do you have?', 'How would you handle a difficult customer?', 'How would you follow workplace rules?'] },
  professional: { reviewChannel: '1582330699913109584', title: 'Professional Services License', role: '1581994861752750200', description: 'Apply for a professional services license.', questions: ['What is your in-game name?', 'Which services do you want to provide?', 'What relevant experience do you have?', 'How will you protect client information?', 'How will you handle a client complaint?'] },
  ownership: { reviewChannel: '1582330979471851530', title: 'Business Ownership', role: '1581994655887925339', description: 'Apply to own and operate a business.', questions: ['What is your in-game name?', 'What is your proposed business name?', 'Describe your business and its services.', 'How will you manage staff and customers?', 'How will you handle customer complaints?'] }
};
const row = (...x) => new ActionRowBuilder().addComponents(...x);
const button = (id, label) => new ButtonBuilder().setCustomId(id).setLabel(label).setStyle(ButtonStyle.Secondary);
const safe = { parse: [] };
const locks = new Set();

function panelPayload(id) {
  const children = [
    { type: 12, items: [{ media: { url: 'attachment://apply-banner.png' } }] },
    { type: 10, content: '## Application Section & Information\nChoose an application below. The bot will send you a private form in DMs. After you submit it, staff will review your answers.' }
  ];
  for (const [key, item] of Object.entries(types)) {
    if (children.length > 2) children.push({ type: 14, divider: true, spacing: 1 });
    children.push({ type: 9, components: [{ type: 10, content: '**' + item.title + '**\n' + item.description }], accessory: { type: 2, style: 2, custom_id: 'application_open:' + key, label: 'Apply' } });
  }
  return { flags: 32768, nonce: id, enforceNonce: true, files: [{ attachment: path.join(__dirname, 'assets/apply-banner.png'), name: 'apply-banner.png' }], components: [{ type: 17, components: children }], allowedMentions: safe };
}

function containsApplicationButton(components) {
  return Array.from(components || []).some(component => {
    const data = typeof component.toJSON === 'function' ? component.toJSON() : component;
    return String(data.custom_id || data.customId || '').startsWith('application_open:') ||
      containsApplicationButton(data.components) ||
      (data.accessory && containsApplicationButton([data.accessory]));
  });
}
async function refreshPanel(channel, commandId) {
  const messages = await channel.messages.fetch({ limit: 100 });
  const existing = messages.find(message => message.author.id === channel.client.user.id && containsApplicationButton(message.components));
  if (existing) {
    const { nonce, enforceNonce, ...payload } = panelPayload(commandId);
    await existing.edit({ ...payload, attachments: [] });
    return;
  }
  if (commandId) await channel.send(panelPayload(commandId));
}

function form(key, userId) {
  const modal = new ModalBuilder().setCustomId('application_form:' + key + ':' + userId).setTitle(types[key].title + ' Application');
  types[key].questions.forEach((question, n) => modal.addComponents(row(new TextInputBuilder().setCustomId('answer_' + n).setLabel(key === 'bar' ? 'Question ' + (n + 1) : question).setStyle(n === 0 && key !== 'bar' ? TextInputStyle.Short : TextInputStyle.Paragraph).setRequired(true).setMaxLength(n === 0 && key !== 'bar' ? 100 : 700))));
  return modal;
}
function canReview(i) { return i.inGuild() && i.guildId === GUILD && i.member?.roles?.cache?.has(REVIEW_ROLE); }
function install(bot) {
  bot.once('clientReady', async () => {
    try {
      const guild = await bot.guilds.fetch(GUILD);
      for (const [key, type] of Object.entries(types)) {
        try {
          const channel = await guild.channels.fetch(type.reviewChannel);
          if (!channel?.isTextBased() || !channel.isSendable()) throw new Error('Review channel is not sendable');
          console.log('Application review channel found:', key);
        } catch (error) { console.error('Application review channel check failed:', key, error.code || error.message); }
      }
    } catch (error) { console.error('Application review channel check failed:', error.code || error.message); }
  });
  bot.on('interactionCreate', async i => {
    try {
      if (i.isButton() && i.customId.startsWith('application_open:')) {
        const key = i.customId.split(':')[1];
        if (!types[key] || !i.inGuild() || i.guildId !== GUILD) return;
        await i.deferReply({ ephemeral: true });
        try {
          const questions = types[key].questions.map((q, n) => (n + 1) + '. ' + q).join('\n');
          await i.user.send({ embeds: [new EmbedBuilder().setTitle(types[key].title + ' Application').setDescription('Answer these questions in the form below:\n\n' + questions + '\n\nDo not share passwords or sensitive personal information.')], components: [row(button('application_begin:' + key + ':' + i.user.id, 'Open application form'))], allowedMentions: safe, nonce: i.id, enforceNonce: true });
          await i.editReply('Application sent to your DMs! Open the form there to answer the questions.');
        } catch (error) {
          console.error('Application DM failed:', error.code || error.message);
          const questions = types[key].questions.map((q, n) => (n + 1) + '. ' + q).join('\n');
          await i.editReply({ content: 'I could not send you a DM. Please answer these questions in the private form below:\n\n' + questions, components: [row(button('application_begin:' + key + ':' + i.user.id, 'Open private application form'))] });
        }
        return;
      }
      if (i.isButton() && i.customId.startsWith('application_begin:')) {
        const [, key, applicantId] = i.customId.split(':');
        if (!types[key] || (i.inGuild() && i.guildId !== GUILD)) return;
        if (applicantId && applicantId !== i.user.id) return i.reply({ content: 'This application form belongs to another member.', ephemeral: true });
        if (i.inGuild() && !applicantId) return;
        await i.showModal(form(key, i.user.id)); return;
      }
      if (i.isModalSubmit() && i.customId.startsWith('application_form:')) {
        const [, key, applicantId] = i.customId.split(':');
        if (!types[key] || (i.inGuild() && i.guildId !== GUILD) || (applicantId && applicantId !== i.user.id)) return;
        if (i.inGuild() && !applicantId) return;
        await i.deferReply(i.inGuild() ? { ephemeral: true } : {});
        const answers = types[key].questions.map((question, n) => ({ name: question, value: i.fields.getTextInputValue('answer_' + n).trim() || 'No answer' }));
        const guild = await bot.guilds.fetch(GUILD);
        const channel = await guild.channels.fetch(types[key].reviewChannel).catch(error => { console.error('Application review channel lookup failed:', error.code || error.message); return null; });
        if (!channel?.isTextBased() || !channel.isSendable()) return await i.editReply('I could not access the application review channel. Please tell staff; your application was not submitted.');
        const embed = new EmbedBuilder().setTitle(types[key].title + ' Application').setDescription('Applicant: <@' + i.user.id + '> (' + i.user.id + ')\nStatus: **Pending review**').addFields(answers).setTimestamp().setFooter({ text: 'application:' + key + ':' + i.user.id + ':pending' });
        try {
          await channel.send({ embeds: [embed], components: [row(button('application_decide:accept:' + key + ':' + i.user.id, 'Accept'), button('application_decide:deny:' + key + ':' + i.user.id, 'Deny'))], allowedMentions: safe, nonce: i.id, enforceNonce: true });
        } catch (error) {
          console.error('Application review channel send failed:', error.code || error.message);
          return await i.editReply('I could not post your application for review. Please tell staff; your application was not submitted.');
        }
        await i.editReply('Application sent for review! Staff will review your answers.'); return;
      }
      if (i.isButton() && i.customId.startsWith('application_decide:')) {
        const [, action, key, userId] = i.customId.split(':');
        if (!canReview(i) || !types[key] || ![types[key].reviewChannel, LEGACY_REVIEW].includes(i.channelId)) return i.reply({ content: 'Only the application reviewer role can review applications in the review channel.', ephemeral: true });
        if (i.message.author.id !== bot.user.id) return;
        if (!['accept', 'deny'].includes(action) || !types[key] || !/^\d{17,20}$/.test(userId) || i.message.embeds[0]?.footer?.text !== 'application:' + key + ':' + userId + ':pending') return i.reply({ content: 'This application is no longer pending.', ephemeral: true });
        const modal = new ModalBuilder().setCustomId('application_result:' + action + ':' + key + ':' + userId + ':' + i.message.id).setTitle(action === 'accept' ? 'Accept application' : 'Deny application');
        modal.addComponents(row(new TextInputBuilder().setCustomId('result_message').setLabel('Message to the applicant').setStyle(TextInputStyle.Paragraph).setRequired(true).setMaxLength(1000)));
        await i.showModal(modal); return;
      }
      if (i.isModalSubmit() && i.customId.startsWith('application_result:')) {
        const [, action, key, userId, reviewId] = i.customId.split(':');
        if (!canReview(i) || !types[key] || ![types[key].reviewChannel, LEGACY_REVIEW].includes(i.channelId)) return i.reply({ content: 'Only the application reviewer role can review applications in the review channel.', ephemeral: true });
        if (!['accept', 'deny'].includes(action) || !types[key] || !/^\d{17,20}$/.test(userId) || !/^\d{17,20}$/.test(reviewId)) return i.reply({ content: 'Invalid review.', ephemeral: true });
        if (locks.has(reviewId)) return i.reply({ content: 'This application is already being processed.', ephemeral: true });
        locks.add(reviewId);
        try {
          await i.deferReply({ ephemeral: true });
          const note = i.fields.getTextInputValue('result_message').trim();
          if (!note) return await i.editReply('Please provide a result message.');
          const channel = await i.guild.channels.fetch(i.channelId);
          const original = await channel.messages.fetch(reviewId);
          if (original.author.id !== bot.user.id || original.embeds[0]?.footer?.text !== 'application:' + key + ':' + userId + ':pending') return await i.editReply('This application is no longer pending.');
          const results = await i.guild.channels.fetch(RESULTS);
          if (!results?.isTextBased() || !results.isSendable()) throw new Error('Results channel unavailable');
          if (action === 'accept') {
            const member = await i.guild.members.fetch(userId).catch(() => null);
            if (!member) return await i.editReply('The applicant is no longer in the server, so I could not assign the role. The application remains pending.');
            try { await member.roles.add(types[key].role, 'Application accepted by ' + i.user.id); }
            catch (error) { console.error('Application role assignment failed:', error.code || error.message); return await i.editReply('I could not assign the role. Check my Manage Roles permission and role hierarchy. The application remains pending.'); }
          }
          const status = action === 'accept' ? 'Passed' : 'Denied';
          const file = action === 'accept' ? 'passed-banner.png' : 'failed-banner.png';
          const embed = new EmbedBuilder().setTitle(types[key].title + ' — ' + status).setDescription(note).setImage('attachment://' + file).setFooter({ text: 'TXRP | Business Association' }).setTimestamp();
          try {
            await results.send({ content: '<@' + userId + '>', embeds: [embed], files: [{ attachment: path.join(__dirname, 'assets', file), name: file }], allowedMentions: { users: [userId] }, nonce: 'r' + reviewId, enforceNonce: true });
          } catch (error) {
            console.error('Application result posting failed:', error.code || error.message);
            return await i.editReply(action === 'accept' ? 'The role was assigned, but I could not post the acceptance result. The application remains pending; check my access to the results channel and try again.' : 'I could not post the denial result. The application remains pending; check my access to the results channel and try again.');
          }
          const updated = EmbedBuilder.from(original.embeds[0]).setDescription('Applicant: <@' + userId + '> (' + userId + ')\nStatus: **' + status + '**\nReviewed by: <@' + i.user.id + '>').setFooter({ text: 'application:' + key + ':' + userId + ':' + action });
          try {
            await original.edit({ embeds: [updated], components: [row(button('application_closed:' + reviewId, status).setDisabled(true))], allowedMentions: safe });
          } catch (error) {
            console.error('Application review status update failed:', error.code || error.message);
            return await i.editReply('The ' + (action === 'accept' ? 'acceptance' : 'denial') + ' was posted, but I could not update the review message. Please check the results channel before retrying.');
          }
          let dmDelivered = false;
          try {
            const applicant = await bot.users.fetch(userId);
            await applicant.send({ content: 'Your ' + types[key].title + ' application was **' + (action === 'accept' ? 'accepted' : 'denied') + '**.\n\n' + note, allowedMentions: safe, nonce: 'd' + reviewId, enforceNonce: true });
            dmDelivered = true;
          } catch (error) { console.error('Application decision DM failed:', error.code || error.message); }
          await i.editReply('Application ' + (action === 'accept' ? 'accepted' : 'denied') + '. The result was posted' + (dmDelivered ? ' and the applicant was notified by DM.' : '; I could not DM the applicant.'));
        } finally { locks.delete(reviewId); }
      }
    } catch (error) {
      console.error('Application operation failed:', error.code || error.message);
      const text = 'I could not complete this application action. Please check the bot permissions and try again.';
      if (i.deferred && !i.replied) await i.editReply(text).catch(() => {});
      else if (i.replied && i.inGuild()) await i.followUp({ content: text, ephemeral: true }).catch(() => {});
      else if (!i.replied) await i.reply(i.inGuild() ? { content: text, ephemeral: true } : { content: text }).catch(() => {});
    }
  });
}
module.exports = { install, panelPayload, refreshPanel };
