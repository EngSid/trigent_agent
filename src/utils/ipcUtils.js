export async function fetchFromDb(clerkUserId) {
  try {
    // Fetch user details from DB
    const userDetailsDB = await window.electronAPI.getUserDetailsFromDB(clerkUserId);
    console.info(`User details from DB 123:`, userDetailsDB);

    if (!userDetailsDB?.id) {
      console.error(`❌ DB Check Failed: No valid user found in internal DB for Clerk user ID: ${clerkUserId}`);
      
      // Wipe any temporarily stored Clerk session
      localStorage.removeItem('clerkSessionToken');
      await window.electronAPI.deleteUser();
    
      // Optionally show a toast / UI alert later
      alert(`❌ DB Check Failed: No valid user found in internal DB for Clerk user ID: ${clerkUserId}`);
    
      // Reload the app or return to login view
      window.location.reload(); // ⛔ This will force re-login (since sessionToken will be missing)
      return;
    }

    const primaryKeyUserId = userDetailsDB.id; // Extract primary key from response

    // Fetch user organization details using the primary key user ID
    const userOrgDetails = await window.electronAPI.getUserOrgDetailsFromDB(primaryKeyUserId);
    localStorage.setItem('userImageClerk', userDetailsDB?.clerkData?.image_url);
    let organizationArray = userOrgDetails?.data || [];

    /* if(userOrgDetails?.data[0]?.org_clerk_id) {
      console.info(`User organization details:`, userOrgDetails?.data[0]?.org_clerk_id);
      localStorage.setItem('organization', JSON.stringify(userOrgDetails?.data[0]));
    } */

      // SUPER ADMIN fallback if no org exists
    if (organizationArray.length === 0) {
      console.warn("Super admin detected — no organization found. Using fallback organization.");
      organizationArray = [
        {
          created_at: new Date().toISOString(),
          default_org: null,
          id: "999", // fake internal ID
          joined_at: new Date().toISOString(),
          org_clerk_id: "super_admin_fallback_org_clerk_id",
          org_email: "superadmin@fallback.com",
          org_id: "837c9223-ed38-4d61-9a34-c66bdbbdf410",
          org_logo: null,
          org_name: "Opnbook Super Admin Org",
          org_slug: "opnbook-super-admin",
          org_uuid: "837c9223-ed38-4d61-9a34-c66bdbbdf410",
          parent_org_id: null,
          role_id: "7", // maybe map this to "super admin" role
          status: "active",
          target: 0,
          team_id: null,
          total_comp: 0,
          updated_at: null,
          user_id: primaryKeyUserId.toString()
        }
      ];
    }

     // Save first org object into localStorage
     localStorage.setItem('organization', JSON.stringify(organizationArray[0]));

    // Merge the fetched DB and organization details into Electron Store
    const mergedData = { 
      ...userDetailsDB, 
      organization: organizationArray
    };

    await window.electronAPI.updateUserWithDb(clerkUserId, mergedData);
  } catch (error) {
    console.error(`Error fetching user details from DB:`, error);
  }
}
