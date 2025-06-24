const os = require('os');
const { logger } = require('../logger');
const Store = require('../Store');
const { getSessionInfo } = require('../auth');


let currentUserId = null;
let org_id = null;
let team_id = null;
let team_name = null;
let total_comp = null;
let user_org = {};
let user = {};
let sessionInfo = {};

function mapOs(platform) {
  logger.info(`platform mapOs:`, platform);
  if(platform === 'darwin') {
    return 'MacIntel'
  }
  if(platform === 'win32') {
    return 'Win32'
  }
}

async function loadUserData() {
  try {
    const userData = await Store.get('user');
    if (userData && userData?.db) {
      currentUserId = userData?.db?.id;
      logger.info('Current User ID set to:', currentUserId);
      user = {...userData};
      return user;
    } else {
      logger.warn('No user data found in Electron-store.');
    }
  } catch (error) {
    logger.error('Error loading user data from Electron-store:', error);
  }
}

async function loadUserOrgData() {
  try {
    const userData = await Store.get('user');

    if (userData && userData?.db?.organization?.length > 0) {
      const organization = userData.db.organization[0]; // Access first organization object
      const team = userData.db?.team;
      logger.info('Current Org UUID set to:', organization.org_uuid);
      org_id = organization.org_uuid;
      team_id = team.id;
      team_name = team.team_name;
      total_comp = organization.total_comp;
      user_org = { ...organization };
      return user_org;
    } else {
      logger.warn('No organization data found in Electron-store.');
    }
  } catch (error) {
    logger.error('Error loading user data from Electron-store:', error);
  }
}

async function loadSession() {
  try {
    const userData = await Store.get('user');
    if (userData && userData?.id) {
      const response = await getSessionInfo(userData?.id);
      sessionInfo = response?.sessionInfo;
      logger.info(`session Info:`, sessionInfo);
    }
  } catch (err) {
    logger.error('Error loading user data from Electron-store:', err);
  }
}


// Call loadUserData when the module is loaded
loadUserData().finally(() => {});
loadUserOrgData().finally(() => {});
loadSession().finally(() => {});

// Helper to prepare the payload
async function preparePayload(service, conversations, chat_url) {
  console.log(`preparing payload for ${service} data:`, JSON.stringify({
    service,
    conversations,
    chat_url
  }, null, 2));
  try {
    await loadUserData();
    await loadUserOrgData();
    await loadSession();
    // Fetch required data
    // let org_id = await Store.get("user");
    if (!org_id) {
      logger.error("Org ID not found in Electron Store. could be super admin");
      // throw new Error("Org ID not found.");
      org_id = "837c9223-ed38-4d61-9a34-c66bdbbdf410" // TEMP SOLution: add this uuid for super admin
    }

    if (!currentUserId) {
      logger.warn("currentUserId is not set. Attempting to load user data.");
      await loadUserData(); // Load user data function
      if (!currentUserId) {
        throw new Error("User ID is still not set after loading.");
      }
    }

    console.log(`userrrrr:`, JSON.stringify(user));
    console.log(`sessionss from payload:`, JSON.stringify(sessionInfo));

    // Prepare the payload
    const payload = {
      context: {
        org_id,
        user_id: currentUserId,
        platform: service,
        chat_url,
        team_name,
        total_comp,
        session_id: sessionInfo?.latest_activity?.id,
        agent_type: 'desktop'
      },
      data: {
        conversations: conversations.map(convo => ({
          ...convo,
          session_id: sessionInfo?.latest_activity?.id
        }))
      },
    };

    // Validate payload (optional)
    validatePayload(payload);

    return payload;
  } catch (error) {
    logger.error("Error preparing payload:", error);
    throw error;
  }
}

// Optional: Add schema validation
function validatePayload(payload) {
  const { context, data } = payload;
  logger.info(`validataing following payload:`, JSON.stringify(payload, null, 2));

  if (!context.org_id || !context.user_id || !context.platform || !context.chat_url) {
    throw new Error("Invalid payload: Missing required context fields.");
  }

  if (!data.conversations || !Array.isArray(data.conversations)) {
    throw new Error("Invalid payload: Conversations must be an array.");
  }
}

function getUserAgent() {
  const platform = os.platform(); // 'win32', 'darwin', 'linux'
  
  if (platform === 'darwin') {
    return 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36';
  } else if (platform === 'win32') {
    return 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36';
  } else {
    return 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Safari/537.36';
  }
}

module.exports = { preparePayload, getUserAgent, loadUserData, loadUserOrgData, mapOs, loadSession };
