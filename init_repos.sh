#!/bin/bash

# Configuration
USERNAME="Muhammad Zaidan"
EMAIL="mr.zaidan@proton.me"
REMOTE_BASE="https://em_jei:glpat-PVkhxjtKT0GCNwDbD7Iwt286MQp1Oml5amQ0Cw.01.12199rqsz@gitlab.com/kang-budakpkl"
COMMIT_MSG="chore: first commit mamang"

init_and_push() {
    local dir=$1
    local group=$2 # backend or frontend
    local name=$(basename "$dir")
    
    if [ ! -d "$dir" ]; then
        echo "Directory $dir does not exist, skipping..."
        return
    fi

    echo "Processing $group/$name..."
    
    pushd "$dir" > /dev/null

    # Initialize git
    if [ ! -d ".git" ]; then
        git init
        echo "Initialized empty Git repository in $dir"
    else
        echo "Git repository already exists in $dir"
    fi

    # Configure User
    git config --local user.name "$USERNAME"
    git config --local user.email "$EMAIL"

    # Add all files
    git add .

    # Commit if there are changes or if it's a fresh repo
    if ! git rev-parse --verify HEAD >/dev/null 2>&1; then
        # No HEAD means no commits yet
        git commit -m "$COMMIT_MSG"
    else
        # Check if there are staged changes
        if ! git diff-index --quiet HEAD --; then
            git commit -m "$COMMIT_MSG"
        else
            echo "Nothing to commit."
        fi
    fi

    # Rename branch to main
    git branch -M main

    # Setup Remote
    REMOTE_URL="${REMOTE_BASE}/${group}/${name}.git"
    
    if git remote | grep -q "^origin$"; then
        git remote remove origin
    fi
    git remote add origin "$REMOTE_URL"

    # Push
    echo "Pushing to $REMOTE_URL..."
    # We use || true to continue if push fails (e.g. repo doesn't exist on remote)
    git push -u origin main || echo "Failed to push $name. Does the remote repository exist?"

    popd > /dev/null
    echo "----------------------------------------"
}

# Process Backend Services
echo "=== Starting Backend Repos Setup ==="
for d in backend/*/; do
    [ -e "$d" ] || continue
    dir=${d%/}
    init_and_push "$dir" "backend"
done

# Process Frontend Services
echo "=== Starting Frontend Repos Setup ==="
for d in frontend/*/; do
    [ -e "$d" ] || continue
    dir=${d%/}
    init_and_push "$dir" "frontend"
done

echo "All done!"
