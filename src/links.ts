// Routes look like #tasks or #tasks/<project>.
export function projectLink(name: string) {
  return "#tasks" + (name ? "/" + encodeURIComponent(name) : "");
}
