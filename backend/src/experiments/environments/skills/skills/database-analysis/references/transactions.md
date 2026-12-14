
# PostgreSQL Transactions Reference

## ACID

- Atomicity: all-or-nothing transaction execution.
- Consistency: transactions preserve database constraints.
- Isolation: concurrent transactions observe behavior defined by the isolation level.
- Durability: committed changes survive failures within the database's durability guarantees.

## Isolation levels

- Read Committed
- Repeatable Read
- Serializable

Understand the anomalies permitted by each level.

## Locking

- SELECT ... FOR UPDATE
- SELECT ... FOR SHARE
- NOWAIT
- SKIP LOCKED

Consider lock contention, deadlocks, transaction duration and retry behavior.

## Application considerations

- Keep transactions short.
- Handle serialization failures and deadlocks.
- Make retries safe.
- Avoid external network calls inside long-running transactions.
