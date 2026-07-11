---
name: plan
description: Turn the interview into a PRD, then (after my approval) an architecture + task board
---

Step 1: Use the product-manager custom agent to produce docs/PRD.md from
docs/interview-transcript.md. Show me the Scope boundaries table and
Milestones, then STOP and wait for my explicit approval.
Step 2 (only after I approve): Use the architect custom agent to produce
docs/ARCHITECTURE.md and docs/TASKS.md. Show me the stack choices and
the task table, then STOP for my approval.
Treat any extra text after `$plan` as additional context for the planning pass.
