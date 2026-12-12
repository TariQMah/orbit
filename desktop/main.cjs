const {
  app,
  BrowserWindow,
  Menu,
  protocol,
  session,
  shell,
} = require("electron");
const path = require("node:path");
const fs = require("node:fs");
const { readFile } = require("node:fs/promises");

const root = path.join(__dirname, "web");
const home = "orbit://workspace/";
const repository = "https://github.com/arthur-devv/orbit";
app.setName("OrbitDesktop");
app.setPath("userData", path.join(app.getPath("appData"), "OrbitDesktop"));
app.setDesktopName("io.github.arthur_devv.Orbit.desktop");
app.commandLine.appendSwitch("class", "io.github.arthur_devv.Orbit");
protocol.registerSchemesAsPrivileged([
  {
    scheme: "orbit",
    privileges: { standard: true, secure: true, supportFetchAPI: true },
  },
]);

// Only built, local application assets can be requested by the renderer.
const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
};
const assets = new Map([["/", "index.html"]]);
for (const file of fs.readdirSync(path.join(root, "assets"))) {
  if (Object.hasOwn(types, path.extname(file)))
    assets.set("/assets/" + file, "assets/" + file);
}
async function serve(request) {
  const url = new URL(request.url);
  const file = assets.get(url.pathname);
  if (!file || url.host !== "workspace" || request.method !== "GET")
    return new Response(null, { status: 404 });
  return new Response(await readFile(path.join(root, file)), {
    headers: {
      "Content-Type": types[path.extname(file)],
      "Content-Security-Policy":
        "default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
    },
  });
}
let win;
function activate() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}
if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on("second-instance", activate);
  app.on("window-all-closed", () => app.quit());
  app
    .whenReady()
    .then(async () => {
      protocol.handle("orbit", serve);
      session.defaultSession.setPermissionRequestHandler(
        (_contents, _permission, callback) => callback(false),
      );
      session.defaultSession.setPermissionCheckHandler(() => false);
      Menu.setApplicationMenu(null);
      win = new BrowserWindow({
        width: 1280,
        height: 880,
        minWidth: 360,
        minHeight: 500,
        title: "Orbit",
        show: false,
        backgroundColor: "#101014",
        icon: path.join(__dirname, "orbit.png"),
        webPreferences: {
          nodeIntegration: false,
          contextIsolation: true,
          sandbox: true,
          webviewTag: false,
          devTools: false,
        },
      });
      win.webContents.on("will-navigate", (event) => event.preventDefault());
      win.webContents.setWindowOpenHandler(({ url }) => {
        if (url === repository) void shell.openExternal(repository);
        return { action: "deny" };
      });
      win.once("ready-to-show", activate);
      win.on("closed", () => {
        win = undefined;
      });
      await win.loadURL(home);
    })
    .catch((error) => {
      console.error("Orbit failed to start", error);
      app.exit(1);
    });
}
