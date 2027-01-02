# AI tutor

Optional, and off by default, because every answer costs money on your API account. Without it, "Explain
this step" still shows what the execution itself says: the lines that ran, what changed, and what follows.

**What has been tested:** the format of the messages, the limits and the instructions
(`tests/tutor.test.ts`), and that the route refuses requests when it is off. **What has not:** an answer from
the real API, because no key was available.

## Setup

Set these on the server, in `.env.local` or in the settings of the hosting provider:

| Variable               | Meaning                                                       |
| ---------------------- | ------------------------------------------------------------- |
| `AI_TUTOR`             | `on` lets the server answer                                   |
| `ANTHROPIC_API_KEY`    | Your key. Never give it the prefix `NEXT_PUBLIC_`             |
| `NEXT_PUBLIC_AI_TUTOR` | `on` shows the panel                                          |
| `AI_TUTOR_MODEL`       | Optional. The default is `claude-opus-5-6`                    |
| `AI_TUTOR_DAILY_LIMIT` | Optional. Answers per day and server instance, 200 by default |
| `AI_TUTOR_ACCESS_CODE` | Optional, recommended. Only people with this code can ask     |

Claude Opus 5.6 needs an organization with 30-day data retention. With zero data retention, use
`claude-opus-5-5`.

The request allows fallbacks: a question that a safety check declines by mistake is answered by another
model. Remove `fallbacks` and `betas` in `src/app/api/tutor/route.ts` if you do not want that.

## Before you make it public

1. Set a spending limit in the Claude Console. It is the only hard limit.
2. Set an access code.

The server also allows 8 questions in 5 minutes per address and a number per day. These counts are kept in
the memory of one server instance. Several instances do not share them, and a restart resets them.

## What is sent

The name of the algorithm, the input, the current step, and the conversation. Notes, workspaces, progress
and names are not sent, and the server stores and logs nothing. The panel says this before the first
question.

Answers are shown as text. They can be wrong; the execution next to them is computed.
