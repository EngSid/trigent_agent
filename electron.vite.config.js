import { defineConfig, externalizeDepsPlugin, loadEnv } from "electron-vite";
import json from "@rollup/plugin-json";
import react from "@vitejs/plugin-react";
import { globSync } from "glob";
import path from "path";
import copy from "rollup-plugin-copy";
import dotenv from "dotenv";
import { builtinModules } from "module";

// Load environment variables dynamically based on NODE_ENV
const mode = process.env.NODE_ENV || "development";
dotenv.config({ path: `.env.${mode}` });

// Helper function to generate entry points
const generateMainEntries = () => {
  const entries = globSync("src/main/**/*.js");
  return Object.fromEntries(
    entries.map((file) => {
      const name = path
        .relative("src/main", file)
        .replace(path.extname(file), "");
      return [name, path.resolve(__dirname, file)];
    })
  );
};

export default defineConfig({
  main: {
    build: {
      minify: true,
      sourcemap: true,
      rollupOptions: {
        input: generateMainEntries(),
        output: {
          entryFileNames: "[name].js",
        },
        external: [
          ...builtinModules, // Exclude Node.js built-in modules
          "electron", // Exclude Electron modules
          "electron-store", // Exclude electron-store to prevent bundling
          "conf", // Exclude conf
          "ajv",
          "@radix-ui/*",
          "@reduxjs/toolkit",
          "react",
          "react-dom",
        ],
        plugins: [
          json(),
          externalizeDepsPlugin(),
          copy({
            targets: [
              {
                src: path.resolve(__dirname, "src/config/*.json"),
                dest: "out/config/",
              },
            ],
          }),
          copy({
            targets: [
              {
                src: path.resolve(__dirname, "src/services/*.js"),
                dest: "out/services/",
              }
            ],
          }),
        ],
      },
    },
    define: {
      "process.env.VITE_OB_API_BASE": JSON.stringify(process.env.VITE_OB_API_BASE),
      "process.env.VITE_CLERK_CLIENT_SECRET": JSON.stringify(process.env.VITE_CLERK_CLIENT_SECRET),
      "process.env.VITE_CLERK_CLIENT_ID": JSON.stringify(process.env.VITE_CLERK_CLIENT_ID),
      "process.env.VITE_CLERK_AUTH_URL": JSON.stringify(process.env.VITE_CLERK_AUTH_URL),
      "process.env.VITE_CLERK_TOKEN_URL": JSON.stringify(process.env.VITE_CLERK_TOKEN_URL),
      "process.env.VITE_CLERK_USERINFO_URL": JSON.stringify(process.env.VITE_CLERK_USERINFO_URL),
      "process.env.VITE_INTERCOM_HMAC_SECRET": JSON.stringify(process.env.VITE_INTERCOM_HMAC_SECRET),
      "process.env.VITE_CLERK_REDIRECT_URI": JSON.stringify(process.env.VITE_CLERK_REDIRECT_URI),
    },
  },
  preload: {
    build: {
      rollupOptions: {
        input: path.resolve(__dirname, "src/preload/preload.js"),
        plugins: [
          json(),
          externalizeDepsPlugin(),
        ],
      },
    },
  },
  renderer: {
    server: {
      port: 5175,
    },
    plugins: [
      react(),
      copy({
        targets: [
          {
            src: path.resolve(__dirname, "src/lib/commons/*.js"),
            dest: "out/lib/commons",
          },
        ],
      }),
    ],
    css: {
      postcss: "./postcss.config.js",
    },
    build: {
      minify: true,
      sourcemap: true,
      rollupOptions: {
        input: {
          main: path.resolve(__dirname, "src/renderer/index.html"),
          offline: path.resolve(__dirname, "src/renderer/offline.html"),
        },
      },
    },
    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
        "@/components": path.resolve(__dirname, "./src/components"),
        "@/components/ui": path.resolve(__dirname, "./src/components/ui"),
        "@/lib/utils": path.resolve(__dirname, "./src/lib/utils"),
        "@/lib/commons": path.resolve(__dirname, "./src/lib/commons"),
      },
    },
    define: {
      // Properly define `process` and `import.meta.env` for the renderer process
      "process.env": {
        NODE_ENV: JSON.stringify(process.env.NODE_ENV || "production"),
        VITE_DASHBOARD_URL: JSON.stringify(process.env.VITE_DASHBOARD_URL),
        VITE_CLERK_PUBLISHABLE_KEY: JSON.stringify(process.env.VITE_CLERK_PUBLISHABLE_KEY),
        VITE_OB_API_BASE: JSON.stringify(process.env.VITE_OB_API_BASE),
      },
      "import.meta.env": JSON.stringify(
        loadEnv(mode, process.cwd(), "VITE_") // Dynamically load VITE-prefixed env vars
      ),
    },
  },
});
