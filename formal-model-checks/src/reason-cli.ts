import { execFile } from "node:child_process";
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { promisify } from "node:util";
import { writeGameRecordAsTurtle } from "../../contexts/gameplay/mappings/game-record.ts";
import { readContextNames, readDomainFile } from "./formal-model.ts";
import { readPublishedGameRecords } from "./gameplay-rules.ts";
import {
  clearWorkingFolder,
  readImportCatalogEntries,
  readReasonerVerdict,
  writeImportCatalog,
  writeStatementsImportingTheModel,
} from "./reasoning.ts";

const ROBOT_IMAGE = "obolibrary/robot:v1.9.10";
const REPO_IN_CONTAINER = "/repo";
const WORKING_FOLDER = ".reasoning";
const CATALOG = `${WORKING_FOLDER}/catalog-v001.xml`;
const CORE_MODEL = "core-model.ttl";
const VENDORED_GIST = "vendor/gist/14.1.0/gistCore14.1.0.ttl";
const CONTRADICTIONS_FOLDER = "formal-model-checks/contradictions";
const CHECKED_FOLDER = `${WORKING_FOLDER}/checked`;
const CHECKED_ONTOLOGY_BASE = "https://example.com/checked/";

const runCommand = promisify(execFile);
const repoFolder = new URL("../../", import.meta.url).pathname;

interface ReasoningCheck {
  name: string;
  expectsContradiction: boolean;
  input: string;
}

interface CommandResult {
  output: string;
  exitCode: number;
}

async function runRobot(robotArguments: string[]): Promise<CommandResult> {
  const dockerArguments = [
    "run",
    "--rm",
    "--volume",
    `${repoFolder}:${REPO_IN_CONTAINER}`,
    "--workdir",
    REPO_IN_CONTAINER,
    ROBOT_IMAGE,
    "robot",
    ...robotArguments,
  ];
  try {
    const { stdout, stderr } = await runCommand("docker", dockerArguments);
    return { output: `${stdout}${stderr}`, exitCode: 0 };
  } catch (failure) {
    const {
      stdout = "",
      stderr = "",
      code = 1,
    } = failure as {
      stdout?: string;
      stderr?: string;
      code?: number;
    };
    return { output: `${stdout}${stderr}`, exitCode: code };
  }
}

async function requireDocker() {
  try {
    await runCommand("docker", ["info", "--format", "{{.ServerVersion}}"]);
  } catch {
    throw new Error(
      "pnpm reason runs ROBOT in Docker, but Docker isn't running. Start Docker Desktop and try again.",
    );
  }
}

function writeCatalog() {
  const ontologyFiles = [
    ...readContextNames().map((context) => `contexts/${context}/model.ttl`),
    CORE_MODEL,
    VENDORED_GIST,
  ].map((path) => ({ path, turtle: readDomainFile(path) }));
  const catalog = writeImportCatalog(
    readImportCatalogEntries(ontologyFiles),
    REPO_IN_CONTAINER,
  );
  writeFileSync(`${repoFolder}${CATALOG}`, catalog);
}

function writeCheckedStatements(name: string, statements: string) {
  const checkedFile = `${CHECKED_FOLDER}/${name}.ttl`;
  writeFileSync(
    `${repoFolder}${checkedFile}`,
    writeStatementsImportingTheModel(
      `${CHECKED_ONTOLOGY_BASE}${name}`,
      statements,
    ),
  );
  return checkedFile;
}

function writeFixtureChecks(): ReasoningCheck[] {
  return readPublishedGameRecords().map(({ name, gameRecord }) => ({
    name: `The Game Record fixture ${name} agrees with the formal model`,
    expectsContradiction: false,
    input: writeCheckedStatements(name, writeGameRecordAsTurtle(gameRecord)),
  }));
}

function writeContradictionChecks(): ReasoningCheck[] {
  return readdirSync(`${repoFolder}${CONTRADICTIONS_FOLDER}`)
    .filter((fileName) => fileName.endsWith(".ttl"))
    .map((fileName) => {
      const name = fileName.replace(".ttl", "");
      const statements = readDomainFile(`${CONTRADICTIONS_FOLDER}/${fileName}`);
      return {
        name: `The formal model rejects ${name.replaceAll("-", " ")}`,
        expectsContradiction: true,
        input: writeCheckedStatements(name, statements),
      };
    });
}

function reason(input: string) {
  return [
    "reason",
    "--catalog",
    CATALOG,
    "--input",
    input,
    "--reasoner",
    "hermit",
  ];
}

async function explainContradiction(input: string, verdict: string) {
  const checkedFile = input.split("/").at(-1);
  const explanation = `${WORKING_FOLDER}/explanation-of-${checkedFile}.md`;
  const mode =
    verdict === "inconsistent" ? "inconsistency" : "unsatisfiability";
  await runRobot([
    "explain",
    "--catalog",
    CATALOG,
    "--input",
    input,
    "--reasoner",
    "hermit",
    "--mode",
    mode,
    "--unsatisfiable",
    "all",
    "--explanation",
    explanation,
  ]);
  return readFileSync(`${repoFolder}${explanation}`, "utf8");
}

async function runReasoningCheck(check: ReasoningCheck) {
  const { output, exitCode } = await runRobot(reason(check.input));
  const { verdict, unsatisfiableClasses } = readReasonerVerdict(
    output,
    exitCode,
  );
  const foundContradiction = verdict !== "consistent";
  if (foundContradiction === check.expectsContradiction) {
    return { name: check.name, passed: true, detail: "" };
  }
  const detail = foundContradiction
    ? [
        `HermiT found the statements ${verdict}. ${unsatisfiableClasses.join(", ")}`.trim(),
        await explainContradiction(check.input, verdict),
      ].join("\n")
    : "HermiT found no contradiction.";
  return { name: check.name, passed: false, detail };
}

async function runProfileCheck() {
  const name = "The formal model stays within OWL 2 DL";
  const profileReport = `${WORKING_FOLDER}/profile.txt`;
  const { exitCode } = await runRobot([
    "validate-profile",
    "--catalog",
    CATALOG,
    "--input",
    CORE_MODEL,
    "--profile",
    "DL",
    "--output",
    profileReport,
  ]);
  const passed = exitCode === 0;
  const detail = passed
    ? ""
    : readFileSync(`${repoFolder}${profileReport}`, "utf8");
  return { name, passed, detail };
}

async function main() {
  await requireDocker();
  clearWorkingFolder(`${repoFolder}${WORKING_FOLDER}`);
  mkdirSync(`${repoFolder}${CHECKED_FOLDER}`);
  writeCatalog();
  const modelCheck: ReasoningCheck = {
    name: "The formal model is consistent, with no unsatisfiable classes",
    expectsContradiction: false,
    input: CORE_MODEL,
  };
  const checks = [
    modelCheck,
    ...writeFixtureChecks(),
    ...writeContradictionChecks(),
  ];
  const results = await Promise.all([
    runProfileCheck(),
    ...checks.map(runReasoningCheck),
  ]);
  for (const { name, passed, detail } of results) {
    console.log(`${passed ? "✔" : "✖"} ${name}`);
    if (!passed) console.log(detail);
  }
  const failures = results.filter((result) => !result.passed);
  console.log(
    `\n${results.length - failures.length} passed, ${failures.length} failed`,
  );
  if (failures.length > 0) process.exitCode = 1;
}

await main();
