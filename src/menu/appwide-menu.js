const toolsMenuItems = [
    {
      label: "Gemini",
      value: "gemini",
      isSubmenu: false,
    },
    {
      label: "Claude",
      value: "claude",
      isSubmenu: false,
    },
    {
      label: "ChatGPT",
      value: "chatgpt",
      isSubmenu: true,
      subItems: [
        { label: "GPT-4o", value: "chatgpt" },
        { label: "GPT-4o-Mini", value: "gpt-4o-mini" },
        { label: "O1", value: "o1" },
        { label: "O1-Mini", value: "o1-mini" },
        { label: "GPT-4 Legacy", value: "gpt-4" },
        // { label: "GPT-3.5-Turbo-1106", value: "gpt-3.5-turbo-1106" },
      ],
    },
  ];

  const dashboardMenuItems = [
    { label: "Dashboard", value: "Home-Dashboard", isSubmenu: false },
    // { label: "Most Recent", value: "Most-Recent", isSubmenu: false },
    /* {
      label: "Bookmarks",
      value: "Bookmarks",
      isSubmenu: true,
      subItems: [
        { label: "Bookmarks1", value: "Bookmarks1" },
        { label: "Bookmarks2", value: "Bookmarks2" },
      ],
    }, */
  ];

  /* const profileMenuItems = [
    {
      icon: <User className="mr-2" />,
      label: "View Profile",
      onClick: () => console.log("View Profile Clicked"),
    },
    {
      icon: <Users className="mr-2" />,
      label: "Switch Profile",
      onClick: () => console.log("Switch Profile Clicked"),
    },
    {
      icon: <Settings className="mr-2" />,
      label: "Settings",
      onClick: () => console.log("Settings Clicked"),
    },
    {
      icon: <Building2 className="mr-2" />,
      label: "Company Profile",
      onClick: () => console.log("Company Profile Clicked"),
    },
    {
      icon: <Users className="mr-2" />,
      label: "Team",
      onClick: () => console.log("Team Clicked"),
    },
    {
      icon: <HelpCircle className="mr-2" />,
      label: "Support",
      onClick: () => console.log("Support Clicked"),
    },
    {
      icon: <LogOut className="mr-2" />,
      label: "Log Out",
      onClick: () => console.log("Log Out Clicked"),
    },
  ]; */

  const personaOptions = [
    { value: "Loving Grandma", label: "Loving Grandma" },
    { value: "Cheerful Grandpa", label: "Cheerful Grandpa" },
    { value: "Funny Mother", label: "Funny Mother" },
    { value: "Modest Brother", label: "Modest Brother" },
  ];

  const toneOptions = [
    { value: "Inspirational", label: "Inspirational" },
    { value: "Thoughtful", label: "Thoughtful" },
    { value: "Calm", label: "Calm" },
    { value: "Enthusiastic", label: "Enthusiastic" },
    { value: "Informative", label: "Informative" },
    { value: "Witty", label: "Witty" },
  ];

  const libraryDropdown = [
    {
      type: "badge",
      title: "Progress",
      progressMessage: "50% completed",
      progressValue: 50,
      actions: [{ label: "Continue", style: "text-blue-500" }],
    },
    { label: "Library", value: "Library", isSubmenu: false },
    { label: "Most Recent", value: "Most-Recent", isSubmenu: false },

    {
      label: "BookMarks",
      isSubmenu: true,
      subItems: [
        { label: "Bookmarks1", value: "Bookmarks1" },
        { label: "Bookmarks2", value: "Bookmarks2" },
      ],
    },
  ];

  export {
    toneOptions, 
    personaOptions,
    // profileMenuItems,
    toolsMenuItems,
    dashboardMenuItems,
    libraryDropdown    
  };