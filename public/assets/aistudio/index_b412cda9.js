const fs = require('fs');
const path = require('path');
const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const { initializeApp, cert, getApps } = require('firebase-admin/app');
const { getFirestore, FieldValue } = require('firebase-admin/firestore');

const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');
const serviceAccount = require(serviceAccountPath);

const app = getApps().length
    ? getApps()[0]
    : initializeApp({
        credential: cert(serviceAccount)
    });

const db = getFirestore(app);

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: false,
        executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--disable-gpu'
        ],
    }
});

function cleanUndefined(obj) {
    if (obj === undefined) return null;
    if (obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) return obj.map(cleanUndefined);

    const cleaned = {};
    for (const key of Object.keys(obj)) {
        const val = cleanUndefined(obj[key]);
        if (val !== undefined) {
            cleaned[key] = val;
        }
    }
    return cleaned;
}

const CACHE_FILE_PATH = path.join(__dirname, 'local_cache.json');

async function loadSmartCache() {
    try {
        if (fs.existsSync(CACHE_FILE_PATH)) {
            const data = fs.readFileSync(CACHE_FILE_PATH, 'utf8');
            const parsed = JSON.parse(data);
            if (Object.keys(parsed).length > 0) {
                return parsed;
            }
        }
    } catch (e) {
        console.log('[Cache Error] Failed to read local cache:', e.message);
    }

    try {
        console.log('[Cache] Local cache not found, downloading backup from Firebase...');
        const docSnap = await db.collection('bot_metadata').doc('cache_backup').get();
        if (docSnap.exists && docSnap.data()?.cacheData) {
            const cloudCache = docSnap.data().cacheData;
            fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(cloudCache, null, 2), 'utf8');
            return cloudCache;
        }
    } catch (e) {
        console.log('[Cache Error] Failed to fetch cloud cache backup:', e.message);
    }

    return {};
}

async function saveSmartCache(cacheData) {
    try {
        fs.writeFileSync(CACHE_FILE_PATH, JSON.stringify(cacheData, null, 2), 'utf8');
    } catch (e) {
        console.log('[Cache Error] Failed to save local cache:', e.message);
    }

    try {
        const sanitizedData = cleanUndefined(cacheData);
        await db.collection('bot_metadata').doc('cache_backup').set({
            cacheData: sanitizedData,
            updatedAt: new Date().toISOString()
        }, { merge: true });
    } catch (e) {
        console.log('[Cache Error] Failed to save cloud cache backup:', e.message);
    }
}

async function syncGroupParticipants(chat) {
  if (!chat.isGroup || !Array.isArray(chat.participants)) return;
  const groupId = chat.id._serialized;
  const groupName = chat.name || '';
  const groupTags = [groupId, groupName].filter(Boolean);
  if (groupTags.length === 0) return;

  const activeVoterIds = new Set();
  const activePhones = new Set();
  const currentParticipantsMap = {};

  for (const p of chat.participants) {
    const voterId = p.id._serialized;
    activeVoterIds.add(voterId);
    try {
      const contact = await client.getContactById(voterId);
      const phone = contact.number || contact.id?.user || null;
      if (phone) activePhones.add(String(phone).replace(/\D/g, ''));
      const pushName = contact.pushname || contact.name || contact.verifiedName || null;
      const profilePicUrl = await contact.getProfilePicUrl().catch(() => null);

      currentParticipantsMap[voterId] = {
          voterId,
          phone: phone || null,
          pushName: pushName || null,
          profilePicUrl: profilePicUrl || null
      };
    } catch (err) {
      console.log(`[Sync Warning] Skipping participant ${voterId}:`, err.message);
    }
  }

  const localCache = await loadSmartCache();
  const cachedGroup = localCache[groupId] || { groupName: '', participants: {} };

  const isNameChanged = cachedGroup.groupName !== groupName;
  const cachedIds = Object.keys(cachedGroup.participants || {});
  const currentIds = Object.keys(currentParticipantsMap);

  const isParticipantsChanged =
    cachedIds.length !== currentIds.length ||
    currentIds.some(id => !cachedGroup.participants[id] || cachedGroup.participants[id].pushName !== currentParticipantsMap[id].pushName);

  if (!isNameChanged && !isParticipantsChanged) {
    console.log(`[Cache] Group "${groupName}" has no changes. Skipping Firebase write.`);
    return;
  }

  console.log(`[Sync] Changes detected in group "${groupName}" - updating Firebase...`);

  for (const voterId of currentIds) {
    const pData = currentParticipantsMap[voterId];
    const safeId = voterId.replace(/[^a-zA-Z0-9_-]/g, '_');
    try {
      const docData = cleanUndefined({
        voterId: pData.voterId,
        pushName: pData.pushName,
        phone: pData.phone,
        profilePicUrl: pData.profilePicUrl,
        groups: FieldValue.arrayUnion(...groupTags),
        matchedBy: 'BOT_SYNC',
        updatedAt: new Date().toISOString()
      });

      await db.collection('whatsapp_members').doc(safeId).set(docData, { merge: true });
    } catch (err) {
      console.log(`[Sync Error] Failed to save member ${voterId}:`, err.message);
    }
  }

  try {
    const snap = await db.collection('whatsapp_members')
      .where('groups', 'array-contains-any', groupTags)
      .get();
    for (const memberDoc of snap.docs) {
      const data = memberDoc.data();
      const docVoterId = String(data.voterId || '');
      const docPhone = data.phone ? String(data.phone).replace(/\D/g, '') : '';
      const stillInGroup = activeVoterIds.has(docVoterId) || (docPhone && activePhones.has(docPhone));
      if (!stillInGroup) {
        await memberDoc.ref.update({
          groups: FieldValue.arrayRemove(...groupTags),
          updatedAt: new Date().toISOString()
        }).catch(() => {});
      }
    }
  } catch (cleanErr) {
    console.log(`[Cleanup Error] Failed cleaning left members for group ${groupName}:`, cleanErr.message);
  }

  localCache[groupId] = {
      groupName: groupName,
      participants: currentParticipantsMap
  };
  await saveSmartCache(localCache);
}

function setupDailyRestart() {
    setInterval(async () => {
        const now = new Date();
        if (now.getHours() === 6 && now.getMinutes() === 0) {
            console.log('\n--- [Daily Restart] 06:00 AM - Restarting bot to prevent freezes ---');
            try {
                await client.destroy();
            } catch (e) {}
            setTimeout(() => {
                process.exit(0);
            }, 5000);
        }
    }, 60000);
}

client.on('qr', (qr) => {
    console.log('--- Scan the QR code below using WhatsApp ---');
    qrcode.generate(qr, { small: true });
});

client.on('ready', async () => {
    console.log('--- Bot connected successfully - checking hybrid cache & sync ---');

    setupDailyRestart();

    try {
        const chats = await client.getChats();
        for (const chat of chats.filter(c => c.isGroup)) {
            await syncGroupParticipants(chat);
        }
        console.log('--- Group sync and cache check completed ---');
    } catch (e) {
        console.error('Error syncing groups on startup:', e);
    }
});

client.on('authenticated', () => {
    console.log('--- Authentication successful ---');
});

client.on('group_join', async (notification) => {
    try {
        const chat = await notification.getChat();
        if (chat) await syncGroupParticipants(chat);
    } catch (e) {
        console.error('Error handling group join:', e);
    }
});

client.on('group_leave', async (notification) => {
    try {
        const chat = await notification.getChat();
        if (chat) await syncGroupParticipants(chat);
    } catch (e) {
        console.error('Error handling group leave:', e);
    }
});

client.on('message_create', async (msg) => {
    if (msg.type === 'poll_creation') {
        console.log(`\n[New Poll Detected] Question ID: ${msg.id.id}`);

        try {
            const chat = await msg.getChat();
            if (chat) {
                await syncGroupParticipants(chat);
            }

            let rawOptions = msg.pollOptions || [];
            const cleanOptions = rawOptions.map(o => typeof o === 'string' ? o : (o.name || String(o)));

            const pollData = cleanUndefined({
                pollId: msg.id.id,
                group: chat?.id?._serialized || msg.to || msg.from,
                groupId: chat?.id?._serialized || msg.to || msg.from,
                groupName: chat?.name || msg.from,
                question: msg.body,
                options: cleanOptions,
                createdAt: new Date().toISOString()
            });

            await db.collection("polls_events").doc(msg.id.id).set(pollData, { merge: true });

            console.log('>>> Poll saved/updated successfully in Firebase under ID:', msg.id.id);
        } catch (e) {
            console.error('Error saving poll to Firebase:', e);
        }
    }
});

client.on('vote_update', async (vote) => {
    console.log('\n>>> Vote update detected!');

    try {
        let rawSelected = vote.selectedOptions || [];
        const cleanSelected = rawSelected.map(o => typeof o === 'string' ? o : (o.name || String(o)));

        const voteData = cleanUndefined({
            pollId: vote.parentMsgKey ? vote.parentMsgKey.id : 'unknown',
            voter: vote.voter,
            selectedOptions: cleanSelected,
            interractedAt: vote.interractedAtTs,
            timestamp: new Date().toISOString()
        });

        await db.collection("poll_votes").add(voteData);

        try {
            const contact = await client.getContactById(vote.voter);
            const profilePicUrl = await contact.getProfilePicUrl().catch(() => null);
            const safeId = vote.voter.replace(/[^a-zA-Z0-9_-]/g, '_');

            const memberData = cleanUndefined({
                voterId: vote.voter,
                pushName: contact.pushname || contact.name || contact.verifiedName || null,
                phone: contact.number || contact.id?.user || null,
                profilePicUrl: profilePicUrl || null,
                updatedAt: new Date().toISOString()
            });

            await db.collection('whatsapp_members').doc(safeId).set(memberData, { merge: true });
        } catch (contactErr) {}

        console.log('>>> Vote saved successfully to Firebase!');
    } catch (e) {
        console.error('Error saving vote to Firebase:', e);
    }
});

client.initialize().catch(err => {
    console.error('Critical error initializing bot:', err);
});