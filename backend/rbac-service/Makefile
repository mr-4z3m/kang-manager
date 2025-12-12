.PHONY: dev build test lint fmt clean

dev:
	cargo run

build:
	cargo build --release

test:
	cargo test

lint:
	cargo clippy -- -D warnings

fmt:
	cargo fmt
	npx prettier --write .

clean:
	cargo clean
