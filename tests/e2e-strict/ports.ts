// The build is served by vite preview and the same code by the development
// server, which renders inside StrictMode. Each checkout picks its own ports
// so several suites can run on one machine.
export const BUILD_PORT = Number(process.env.E2E_PORT ?? 4173);
export const DEV_PORT = Number(process.env.E2E_DEV_PORT ?? BUILD_PORT + 1000);
