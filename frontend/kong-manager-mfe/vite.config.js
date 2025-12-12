import federation from "@originjs/vite-plugin-federation";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");

  return {
    plugins: [
      react(),
      federation({
        name: "kong-manager-mfe",
        filename: "remoteEntry.js",
        remotes: {
          iamApp: "http://localhost:3001/assets/remoteEntry.js",
          dashboardApp: "http://localhost:3002/assets/remoteEntry.js",
        },
        exposes: {
          "./Gateway": "./src/modules/gateway/GatewayApp.jsx",
          "./Consumers": "./src/modules/consumers/ConsumersApp.jsx",
          "./Advanced": "./src/modules/advanced/AdvancedApp.jsx",
          "./App": "./src/App.jsx",
        },
        shared: ["react", "react-dom", "react-router-dom"],
      }),
    ],
    server: {
      cors: {
        origin: env.VITE_CORS_ALLOWED_ORIGINS ? env.VITE_CORS_ALLOWED_ORIGINS.split(",") : true,
      },
    },
    build: {
      modulePreload: false,
      target: "esnext",
      minify: false,
      cssCodeSplit: false,
    },
  };
});
