# The help agent retrieves its sources from a managed Knowledge Base

The help agent's sources (ADR 0016) are about 42,000 tokens, which fit in every prompt, and putting them all in the prompt would answer at least as well. It retrieves them instead, from an Amazon Bedrock Knowledge Base over S3 Vectors with Titan embeddings, because the project exists to give hands-on experience with these practices, and retrieval-augmented generation is one of them. The cost of retrieval is accepted as part of the point, as ADR 0009 accepted the formal model's upkeep.

The managed Knowledge Base comes first because it gets the whole path working with the least code. If retrieval misses parts of a journey, go-game-help-bot replaces its chunking with its own, one test per chunk headed by its `describe` path. The answer checks keep a run with the whole sources in the prompt beside the retrieval run, to show what retrieval gains or loses.

## Considered Options

- **Every source in every prompt, with no retrieval**: rejected for the learning, not on its merits. Reconsider it if the experience has been had and retrieval only costs answers.
- **Chunking, embedding and querying in go-game-help-bot's own code**: deferred. It teaches more, and comes as its own slice once the managed version works.
- **OpenSearch Serverless as the vector store**: rejected. Its minimum capacity costs hundreds of dollars a month when idle; S3 Vectors costs cents.

## Consequences

- go-game-fe's tests reach the Knowledge Base by an upload to go-game-help-bot's bucket, which starts a sync, so the agent follows the site within minutes of a deploy.
- Prompt caching saves little, since the retrieved chunks change with each question. Answers to the suggested questions on the Help panel are cached instead.
- Each retrieved chunk goes to Claude as a document with Citations turned off. They were on until 2026-12-23, so that a claim citing nothing could be flagged as possibly made up. But Claude copied source sentences beside its own explanations: with the same instructions, 33 of 36 answers copied a sentence with Citations on, and 7 of 36 with them off. When the answer check comes to judge whether an answer is right, it will compare it with the sources itself.
