# Opnbook Agent

![Opnbook Official](https://cdn.prod.website-files.com/67196f70af086a4dd3755a7a/6720b33c7da5915ed6739398_Vector%201.svg "opnbook")

## Prerequisites
### Install node v20.18.1

* Mac: [How to install nodejs](https://nodejs.org/en/learn/getting-started/how-to-install-nodejs)
* Windows:
    - [Step by Step Guide to install nodejs](https://www.youtube.com/watch?v=j8HZpFjPPVU)
    - [Install Nodejs](https://www.guru99.com/download-install-node-js.html)
* Generic Resource: ([How to install NodeJS for all platforms](https://kinsta.com/blog/how-to-install-node-js/))

### You need python for build processes and native modules
Install python3 `v3.10.1` and `2.7.18`. The later is to be on the safe side because python3 is not supported on windows 7 timeline machines and configs which means the app won't compile/build for older configurations.

* Mac: [How to install python on mac](https://www.freecodecamp.org/news/python-version-on-mac-update/)
* Windows
    - Download `Python 3.10` from [Download Python for window](https://www.python.org/downloads/windows/)
    - [Guide to Install python on windows](https://www.howtogeek.com/197947/how-to-install-python-on-windows/)

### Install Electron Globally
`npm install -g electron` // install electron globally

`npm i -g yarn` // install yarn globally (optional)


## **Steps to setup the project**

1. Clone the repo: `git clone https://github.com/opnbook/opnbook-agent.git`
2. Run `cd opnbook-agent` in terminal/powershell
3. Check if you are in right node env: `node -v`, make sure it returns `v20.18.1`
4. Run `npm install`

If everything goes right, make sure you are on main branch and run `npm run start` to get the app up and running. Make sure there are no errors (ignore warnings) in the console/devTools and terminal.

Create a new working branch for yourself following this format: 
`git checkout -b <yourname>/feature-name` and do push your work in this branch only.

## Custom protocol

Opnbook app has its own protocol something like `http://` whcih is `opnbook-app` so that web apps can redirect users to our app by using `opnbook-app://`

NOTE: This works if the app is already installed for the user.

## API Consumption

The agent consumes these backend APIs within opnbook ecosystem:

- for tokenization of conversations
- for rubrification of conversations
- for storing conversations
- for fetching conversations

### @TODO: Need to add the flow of how these calls are being handled for better understanding

## **Release Setup**

Opnbook uses electron-builder to release installers which are cross-platform. We release 3 types of builds: dev, staging, production.
In package.json,

```json
"scripts": {
    "dev": "ELECTRON_ENABLE_LOGGING=true ELECTRON_DEBUG_NOTIFICATIONS=true electron-vite dev --mode development",
    "staging": "electron-vite dev --mode staging", // using vite's mode
    "build:staging": "electron-vite build --mode staging",
    "build": "electron-vite build --mode production",
    "start": "electron-vite preview --mode production",
    "package:stage": "npm run build:staging && electron-builder --config.directories.output=release-staging",
    "package:prod": "npm run build && electron-builder --config.directories.output=release-production", // output directory based on env, hardcoded because builder config cannot be made dynamic within pacakage.json, we need to have .yml config for that
    "dist": "npm run build && electron-builder --dir --config.directories.output=release-production",
    "publish": "",
    "lint": "echo \"No linting configured\""
},
```

We control the environment using vite's mode config instead of relying on NODE_ENV, because we want main and renderer processes to be on the same page and vite helps us achieve that.

1. https://vite.dev/guide/env-and-mode#modes
2. https://electron-vite.org/guide/env-and-mode

And the release distributables are stored in the folder based on the ennvironemnt named release-`env`.



Sources:

- https://gist.github.com/LucaBlackDragon/73428056388d7ee233c15fdebc6c7d71
- https://github.com/gary-archer/oauth.blog/blob/master/public/posts/final-desktop-sample-overview.mdx
- https://www.electronjs.org/docs/latest/api/safe-storage
- https://github.com/electron/electron/issues/42205 (fix for app quit unexpectedly)