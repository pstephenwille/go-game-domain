import { existsSync, readFileSync } from "node:fs";
import { Store } from "oxigraph";

interface Manifest {
  contexts: { name: string }[];
}

export interface ContextModule {
  context: string;
  turtle: string;
}

export function readDomainFile(path: string) {
  return readFileSync(new URL(`../../${path}`, import.meta.url), "utf8");
}

function domainFileExists(path: string) {
  return existsSync(new URL(`../../${path}`, import.meta.url));
}

export function readContextNames() {
  const manifest: Manifest = JSON.parse(readDomainFile("domain.json"));
  return manifest.contexts.map((context) => context.name);
}

export function readContextModules(): ContextModule[] {
  return readContextNames()
    .filter((context) => domainFileExists(`contexts/${context}/model.ttl`))
    .map((context) => ({
      context,
      turtle: readDomainFile(`contexts/${context}/model.ttl`),
    }));
}

export function loadTurtle(...documents: string[]) {
  const store = new Store();
  for (const document of documents) {
    store.load(document, { format: "text/turtle" });
  }
  return store;
}
