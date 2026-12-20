CREATE TABLE users (
    id            SERIAL PRIMARY KEY,
    username      VARCHAR(30) NOT NULL,
    password_hash TEXT NOT NULL,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX users_username_lower_idx ON users (lower(username));

CREATE TABLE user_settings (
    user_id     INT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    currency    VARCHAR(3) NOT NULL DEFAULT '₹',
    group_saved BOOLEAN NOT NULL DEFAULT FALSE,
    flat_saved  BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE members (
    id       SERIAL PRIMARY KEY,
    user_id  INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scope    VARCHAR(5) NOT NULL CHECK (scope IN ('group', 'flat')),
    name     VARCHAR(40) NOT NULL,
    position INT NOT NULL,
    UNIQUE (user_id, scope, name)
);

CREATE TABLE expenses (
    id           SERIAL PRIMARY KEY,
    user_id      INT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    scope        VARCHAR(5) NOT NULL CHECK (scope IN ('group', 'flat')),
    client_id    BIGINT NOT NULL,
    title        VARCHAR(200) NOT NULL,
    type         VARCHAR(20) NOT NULL DEFAULT 'group',
    expense_date DATE,
    amount       NUMERIC(12,2) NOT NULL CHECK (amount > 0),
    paid_by      VARCHAR(40) NOT NULL
);
CREATE INDEX expenses_user_scope_idx ON expenses (user_id, scope);

CREATE TABLE expense_splits (
    expense_id  INT NOT NULL REFERENCES expenses(id) ON DELETE CASCADE,
    member_name VARCHAR(40) NOT NULL,
    position    INT NOT NULL,
    PRIMARY KEY (expense_id, member_name)
);
