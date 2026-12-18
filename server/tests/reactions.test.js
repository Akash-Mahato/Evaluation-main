const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer } = require('./helpers');

let t, ann, bob, cat, chatId, otherChatId, a, b, id;

const react = (socket, payload) => new Promise((resolve) => socket.emit('reactToMessage', { chatId, messageId: id, ...payload }, resolve));
const reactionsOnServer = async () => (await t.api('GET', `/messages/${chatId}`, { token: ann.token })).body.messages.find((m) => m._id === id).reactions;

before(async () => {
	t = await startTestServer();
	[ann, bob, cat] = [await t.register('Ann'), await t.register('Bob'), await t.register('Cat')];
	chatId = (await t.api('POST', '/chats', { token: ann.token, body: { userId: bob.user._id } })).body.chat._id;
	otherChatId = (await t.api('POST', '/chats', { token: ann.token, body: { userId: cat.user._id } })).body.chat._id;
	[a, b] = [await t.socketFor(ann.token), await t.socketFor(bob.token)];
	id = '65f000000000000000000101';
	await new Promise((r) => a.emit('newMessage', { chatId, message: 'react to me', _id: id }, r));
});
after(() => t.stop());

test('a new message has no reactions', async () => {
	assert.deepEqual(await reactionsOnServer(), []);
});

test('a reaction reaches both people live, and is still there after a reload', async () => {
	const toAnn = t.waitFor(a, 'reactionUpdated');
	const toBob = t.waitFor(b, 'reactionUpdated');
	assert.deepEqual(await react(b, { emoji: '❤️' }), { ok: true });
	const expected = { chatId, messageId: id, reactions: [{ user: bob.user._id, emoji: '❤️' }] };
	assert.deepEqual(await toAnn, expected);
	assert.deepEqual(await toBob, expected);
	assert.deepEqual(await reactionsOnServer(), expected.reactions);
});

test('one reaction per person: reacting again changes it, and both people can react', async () => {
	await react(b, { emoji: '👍' });
	await react(a, { emoji: '😂' });
	const reactions = await reactionsOnServer();
	assert.equal(reactions.length, 2);
	assert.deepEqual(reactions.find((r) => r.user === bob.user._id), { user: bob.user._id, emoji: '👍' });
	assert.deepEqual(reactions.find((r) => r.user === ann.user._id), { user: ann.user._id, emoji: '😂' });
});

test('two tabs reacting at the same moment still leave one reaction for that person', async () => {
	const aTab2 = await t.socketFor(ann.token);
	await Promise.all([react(a, { emoji: '😮' }), react(aTab2, { emoji: '😢' }), react(a, { emoji: '🙏' })]);
	assert.equal((await reactionsOnServer()).filter((r) => r.user === ann.user._id).length, 1);
});

test('sending null removes my reaction and leaves the other person\u2019s', async () => {
	const update = t.waitFor(a, 'reactionUpdated');
	assert.deepEqual(await react(a, { emoji: null }), { ok: true });
	assert.deepEqual((await update).reactions, [{ user: bob.user._id, emoji: '👍' }]);
	assert.deepEqual(await reactionsOnServer(), [{ user: bob.user._id, emoji: '👍' }]);
});

test('an emoji that is not on the allowed list is refused', async () => {
	for (const emoji of ['😀', '<script>alert(1)</script>', 'x'.repeat(5000), '', 42, { $ne: 1 }]) {
		assert.equal((await react(b, { emoji })).ok, false, `accepted ${JSON.stringify(emoji)}`);
	}
	assert.deepEqual(await reactionsOnServer(), [{ user: bob.user._id, emoji: '👍' }]);
});

test('an outsider cannot react, and hears nothing about it', async () => {
	const c = await t.socketFor(cat.token);
	let heard = false;
	c.on('reactionUpdated', () => (heard = true));
	assert.equal((await react(c, { emoji: '❤️' })).ok, false);
	await new Promise((r) => setTimeout(r, 150));
	assert.equal(heard, false);
	assert.equal((await reactionsOnServer()).some((r) => r.user === cat.user._id), false);
});

test('a message from another chat cannot be reacted to through this chat', async () => {
	// Ann is in both chats, but the message belongs to the chat with Bob
	const res = await new Promise((r) => a.emit('reactToMessage', { chatId: otherChatId, messageId: id, emoji: '❤️' }, r));
	assert.equal(res.ok, false);
	assert.equal((await reactionsOnServer()).some((r) => r.emoji === '❤️'), false);
});

test('bad ids are refused without crashing', async () => {
	assert.equal((await react(a, { messageId: 'nope', emoji: '👍' })).ok, false);
	assert.equal((await react(a, { chatId: 'nope', emoji: '👍' })).ok, false);
	assert.equal((await react(a, { messageId: '65f0000000000000000fffff', emoji: '👍' })).ok, false);
});
