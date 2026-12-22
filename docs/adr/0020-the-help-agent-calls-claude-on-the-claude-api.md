# The help agent calls Claude on the Claude API

The help agent calls Claude Haiku 5.5 on the Claude API, not on Amazon Bedrock. Bedrock refuses Haiku 5.5 to this account, even though it reports the model as granted, and only Haiku 4.5 could stand in for it there, at ten times the price. The Lambda holds a Claude API key, created in a Claude Console workspace of its own. That workspace's $5 monthly spend limit backs up help's own spend cap, which still stops answering at $5 a month. The key is an SST secret that only the user sets.

This supersedes ADR 0018.

## Considered Options

- **Stay on Bedrock with Haiku 4.5 until Haiku 5.5 is allowed**: rejected. Nothing showed when Bedrock would allow it, and the checks and instructions were being tuned to a model help would not keep.
- **Rely on help's own cap alone, without the workspace limit**: rejected. The workspace limit is enforced by Anthropic, so a bug in the cap can't spend past it. It replaces the AWS Budget alert as the backstop.
- **Store the key in Secrets Manager**: rejected for now. An SST secret is encrypted in SSM, and SST already passes it to the Lambda.

## Consequences

- There is now a key that can leak. Only help's Lambda reads it, and a leaked key can spend at most the workspace's limit.
- Help depends on two vendors once the Knowledge Base arrives (ADR 0017): Anthropic answers, and AWS embeds and retrieves.
- Claude features reach help when they reach the Claude API, without waiting for Bedrock.
