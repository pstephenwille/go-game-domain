# Claude on Bedrock, behind help's own spend cap

Superseded by [ADR 0020](./0020-the-help-agent-calls-claude-on-the-claude-api.md): Bedrock refused Haiku 5.5 to this account.

The help agent's endpoint is open to anyone, signed in or not, so its spend needs a hard ceiling. It runs Claude Haiku 5.5 on Amazon Bedrock, and go-game-help-bot caps the spend itself: each answer's token usage is added to a monthly total in DynamoDB, and help stops answering when the total reaches $5. An AWS Budget alert stays behind it as a backstop. Bedrock was chosen over the Claude API because the Lambda then calls Claude with its IAM role, so there is no API key to store or leak, and the Knowledge Base, the embeddings and the model share one provider and one bill. Haiku 5.5 was chosen as the cheapest Claude model there.

## Considered Options

- **The Claude API, with a spend limit on its own Console workspace**: rejected. The limit is hard and set by hand, but it needs an API key in SSM and a second vendor, and help's own cap gives the same ceiling.
- **Relying on AWS Budgets alone**: rejected. Budgets refresh a few times a day, and a Budgets action that denies Bedrock acts hours late.
- **A cheaper model from another provider**: rejected for now. The difference is cents a month at this volume; the answer checks can score one on the same questions later.

## Consequences

- The cap is code, so it is tested like code, and it reads its prices from Bedrock's published rates.
- The cap ships in the first slice, while the Help item is still hidden, because the endpoint's address is public from the start.
- Claude features that reach Bedrock late, or not at all, are not available to help.
