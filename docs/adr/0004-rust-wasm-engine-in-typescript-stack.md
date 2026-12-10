# Rules engine in Rust, compiled to WASM, inside a TypeScript stack

The rules engine is written in Rust and compiled to WebAssembly. The rest of the system (Fastify backend, TanStack Start frontend, the domain package) stays in TypeScript and calls the engine through its WASM bindings. One compiled artifact runs in the browser and in the backend's Lambda runtime, which gives the identical behavior ADR 0003 requires. The cross-language boundary is deliberate: the project exists to prove the AI-factory layers, and agents building across two languages with a contract between them is part of what is being tested.

## Considered Options

- **TypeScript engine shared as a package**: rejected. It is simpler to build and debug, and it would also run in both places. But it leaves the cross-language case untested, and the engine's AGA rules and Situational Superko checks suit a language with strict types and predictable performance.
- **Separate engines for browser and backend**: rejected. Two implementations of the same rules will drift, which breaks the guarantee that a move the browser accepts is a move the backend accepts.

## Consequences

- Builds need a Rust and wasm-pack toolchain, both locally and in CI.
- The TypeScript side reaches the engine only through its generated bindings, so the binding interface is a contract and is versioned like one.
- WASM loading adds startup cost in the browser and on Lambda cold starts, which is measured once the walking skeleton is deployed.
