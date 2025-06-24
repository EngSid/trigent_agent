const { shell } = require("electron");
const Store = require("./Store");
const { logger } = require("./logger");
const crypto = require("crypto");
require("dotenv").config();

const CLERK_CLIENT_ID = process.env.VITE_CLERK_CLIENT_ID;
const CLERK_CLIENT_SECRET = process.env.VITE_CLERK_CLIENT_SECRET;
const CLERK_AUTH_URL = process.env.VITE_CLERK_AUTH_URL;
const CLERK_TOKEN_URL = process.env.VITE_CLERK_TOKEN_URL;
const CLERK_USERINFO_URL = process.env.VITE_CLERK_USERINFO_URL;
const CLERK_REDIRECT_URI = process.env.VITE_CLERK_REDIRECT_URI;

/**
 * ✅ Open Clerk OAuth Login Page
 */
async function initiateOAuthLogin() {
  const state = crypto.randomBytes(16).toString("hex"); // Generate secure state
  const codeVerifier = crypto.randomBytes(64).toString("base64url"); // Generate valid PKCE code_verifier

  // ✅ Generate a SHA256 hash of the codeVerifier for PKCE
  const codeChallenge = crypto.createHash("sha256").update(codeVerifier).digest("base64url");

  logger.info(`Generated PKCE Code Verifier: ${codeVerifier}`);
  logger.info(`Generated PKCE Code Challenge (SHA256): ${codeChallenge}`);

  await Store.set("oauth_state", state);
  await Store.set("code_verifier", codeVerifier); // Store the original code_verifier

  // const authUrl = `https://clerk.staging.opnbook.com/oauth/authorize?client_id=rwJzioZpO14XIUnQ&redirect_uri=opnbook-app://auth-callback&response_type=code&scope=email%20openid%20private_metadata%20profile%20public_metadata&state=${state}&code_challenge=${codeChallenge}&code_challenge_method=S256`;
  const authUrl = `${CLERK_AUTH_URL}?client_id=${CLERK_CLIENT_ID}&redirect_uri=${CLERK_REDIRECT_URI}&response_type=code&scope=email%20openid%20private_metadata%20profile%20public_metadata&state=${state}&code_challenge=${codeChallenge}&code_challenge_method=S256`;

  logger.info(`OAuth Auth URL:`, authUrl);
  await shell.openExternal(authUrl);
}


/**
 * ✅ Exchange Authorization Code for Access Token
 */
async function exchangeAuthCodeForToken(authCode) {
  try {
    const codeVerifier = await Store.get("code_verifier"); // ✅ Retrieve PKCE verifier

    if (!codeVerifier || codeVerifier.length < 43) {
      logger.error("❌ Invalid PKCE Code Verifier: ", codeVerifier);
      return null;
    }

    // const response = await fetch("https://clerk.staging.opnbook.com/oauth/token", { 
    // uncomment above for staging
    const response = await fetch(`${CLERK_TOKEN_URL}`, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        client_id: CLERK_CLIENT_ID,
        client_secret: CLERK_CLIENT_SECRET, // Ensure correct secret
        grant_type: "authorization_code",
        redirect_uri: `${CLERK_REDIRECT_URI}`,
        code: authCode,
        code_verifier: codeVerifier, // ✅ Send the correct PKCE code_verifier
      }),
    });

    const data = await response.json();
    logger.info(`OAuth Token Exchange Response:`, JSON.stringify(data));

    if (data.access_token) {
      logger.info("✅ Access Token Received:", data.access_token);
      await Store.set("clerk_access_token", data.access_token);
      await Store.set("token_data", data);
      return data; // ✅ Return access token for session
    } else {
      logger.error("❌ Token exchange failed:", data);
      return null;
    }
  } catch (error) {
    logger.error("❌ Error exchanging token:", error.message);
    return null;
  }
}



/**
 * ✅ Fetch User Info from Clerk API
 */
async function fetchUserData() {
  const token = await Store.get("clerk_access_token");
  
  if (!token) {
    logger.error("❌ No auth token found!");
    return;
  }

  try {
    // const response = await fetch(`https://clerk.staging.opnbook.com/oauth/userinfo`, {
    const response = await fetch(`${CLERK_USERINFO_URL}`, {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP error! Status: ${response.status}`);
    }

    const userData = await response.json();
    logger.info("✅ User Data:", userData);
    Store.set("user_info", userData);
    return userData; // Return the user data
  } catch (error) {
    logger.error("❌ Failed to fetch user data:", error.message);
    return null;
  }
}

async function getSessionInfo(userId) {
  // session/user_2uUq8QWL3L8uKW4eEKLqipQPaDO
  try {
    const response = await fetch(
      `${process.env.VITE_OB_API_BASE}/session/${userId}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "Accept": "application/json",
        },
      }
    );

    console.log(`ress response session:`, response);

    if (!response.ok) {
      logger.error(`server error occured during fetching session info ->`, response.status, response.statusText);
      return {
        status: response.status,
        message: "server error occured during session info"
      }
    }
    
    const data = await response.json();
    logger.info(`get session data:`, JSON.stringify(data));
    logger.info(`get session data 2121323455:`, JSON.stringify(data?.data));
    return {
      status: 200,
      sessionInfo: data?.data
    };
    
    // setSearchResults(data.uniqueRecords); // Use the `uniqueRecords` key from the response
    // setIsModalOpen(true); // Open the modal to display results
  } catch (err) {
    return err;
    // setError(err.message);
  }
}

module.exports = { initiateOAuthLogin, exchangeAuthCodeForToken, fetchUserData, getSessionInfo };
